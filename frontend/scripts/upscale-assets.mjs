// AI super-resolution (ESRGAN-thick, 4x) of the original Amerigam mockup crops.
//
// Re-crops every asset listed in extract-assets.mjs from reference/screens and writes a 4x
// upscaled version into frontend/public/assets. Images that are already upscaled are skipped,
// so an interrupted run can be resumed. Slow on CPU (about 30-60 minutes for all assets).
//
// Its tools are NOT project dependencies. Install them in a separate folder and run from there:
//   mkdir upscaler && cd upscaler && npm init -y
//   npm i @tensorflow/tfjs@4 @tensorflow/tfjs-backend-wasm@4 @upscalerjs/esrgan-thick@1 sharp
//   cp <project>/frontend/scripts/upscale-assets.mjs . && node upscale-assets.mjs <project> [filterRegex]
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import * as tf from '@tensorflow/tfjs';
import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const root = process.argv[2];
const filter = process.argv[3] ? new RegExp(process.argv[3]) : null;
const SCALE = 4;
const TILE = 64;
const PAD = 8;

const wasmDir = dirname(require.resolve('@tensorflow/tfjs-backend-wasm')).replace(/\\/g, '/') + '/';
setWasmPaths(wasmDir);
await import('@tensorflow/tfjs-backend-wasm');
await tf.setBackend('wasm');
await tf.ready();

// Custom layers used by the ESRGAN-thick model (same as @upscalerjs/esrgan-thick setup()).
class MultiplyBeta extends tf.layers.Layer {
  static className = 'MultiplyBeta';
  constructor() { super({}); this.beta = 0.2; }
  call(inputs) { return tf.mul(Array.isArray(inputs) ? inputs[0] : inputs, this.beta); }
}
class PixelShuffle4x extends tf.layers.Layer {
  static className = 'PixelShuffle4x';
  constructor() { super({}); }
  computeOutputShape(s) { return [s[0], s[1], s[2], 3]; }
  call(inputs) { return tf.depthToSpace(Array.isArray(inputs) ? inputs[0] : inputs, 4, 'NHWC'); }
}
tf.serialization.registerClass(MultiplyBeta);
tf.serialization.registerClass(PixelShuffle4x);

const here = dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const modelDir = join(here, 'node_modules/@upscalerjs/esrgan-thick/models/x4/');
const model = await tf.loadLayersModel(tf.io.fileSystem ? tf.io.fileSystem(modelDir + 'model.json') : {
  load: async () => {
    const json = JSON.parse(readFileSync(modelDir + 'model.json', 'utf8'));
    const specs = json.weightsManifest.flatMap((g) => g.weights);
    const bufs = json.weightsManifest.flatMap((g) => g.paths.map((p) => readFileSync(modelDir + p)));
    const total = Buffer.concat(bufs);
    return {
      modelTopology: json.modelTopology,
      weightSpecs: specs,
      weightData: total.buffer.slice(total.byteOffset, total.byteOffset + total.byteLength),
      format: json.format, generatedBy: json.generatedBy, convertedBy: json.convertedBy,
    };
  },
});

/** Upscales an RGB raw buffer (w×h×3) 4x, tile by tile with overlap to hide seams. */
function upscaleRaw(raw, w, h) {
  const out = new Uint8Array(w * SCALE * h * SCALE * 3);
  const input = tf.tidy(() => tf.tensor3d(new Uint8Array(raw), [h, w, 3]).toFloat().div(255));
  for (let ty = 0; ty < h; ty += TILE) {
    for (let tx = 0; tx < w; tx += TILE) {
      const x0 = Math.max(0, tx - PAD), y0 = Math.max(0, ty - PAD);
      const x1 = Math.min(w, tx + TILE + PAD), y1 = Math.min(h, ty + TILE + PAD);
      const res = tf.tidy(() => {
        const patch = input.slice([y0, x0, 0], [y1 - y0, x1 - x0, 3]).expandDims(0);
        return model.predict(patch).squeeze().clipByValue(0, 1).mul(255).round().toInt();
      });
      const data = res.dataSync();
      res.dispose();
      const pw = (x1 - x0) * SCALE;
      const cx0 = (tx - x0) * SCALE, cy0 = (ty - y0) * SCALE;
      const cw = (Math.min(tx + TILE, w) - tx) * SCALE, ch = (Math.min(ty + TILE, h) - ty) * SCALE;
      for (let y = 0; y < ch; y++) {
        const src = ((cy0 + y) * pw + cx0) * 3;
        const dst = ((ty * SCALE + y) * w * SCALE + tx * SCALE) * 3;
        out.set(data.subarray(src, src + cw * 3), dst);
      }
    }
  }
  input.dispose();
  return out;
}

// Read the asset table from the extraction script (same crops, same names).
const table = readFileSync(join(root, 'frontend/scripts/extract-assets.mjs'), 'utf8');
const rows = [...table.matchAll(/\[\s*'([^']+)',\s*'([^']+)',\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*(true))?\s*\]/g)]
  .map((m) => ({ rel: m[1], screen: m[2], left: +m[3], top: +m[4], width: +m[5], height: +m[6], round: !!m[7] }))
  .filter((r) => !filter || filter.test(r.rel));

let i = 0;
for (const r of rows) {
  i++;
  const t0 = Date.now();
  { const d = join(root, 'frontend/public/assets', r.rel); if (existsSync(d) && (await sharp(d).metadata()).width >= Math.min(r.width, r.round ? r.height : r.width) * SCALE) { console.log('['+i+'/'+rows.length+'] skip '+r.rel); continue; } }
  const { data, info } = await sharp(join(root, 'reference/screens', r.screen))
    .extract({ left: r.left, top: r.top, width: r.width, height: r.height })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const up = upscaleRaw(data, info.width, info.height);
  let img = sharp(Buffer.from(up), { raw: { width: info.width * SCALE, height: info.height * SCALE, channels: 3 } });
  if (r.round) {
    const s = Math.min(r.width, r.height) * SCALE;
    const mask = Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`);
    img = sharp(await img.resize(s, s).png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }]).flatten({ background: '#242628' });
  }
  const dest = join(root, 'frontend/public/assets', r.rel);
  mkdirSync(dirname(dest), { recursive: true });
  if (r.rel.endsWith('.png')) await img.png({ compressionLevel: 9 }).toFile(dest);
  else await img.jpeg({ quality: 88, mozjpeg: true }).toFile(dest);
  console.log(`[${i}/${rows.length}] ${r.rel} ${r.width}x${r.height} -> ${r.width * SCALE}x${r.height * SCALE} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
console.log('done');

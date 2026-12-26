// Creates a WebP twin next to every JPG/PNG under public/assets/images (SmartImage serves the twin
// and falls back to the original if a twin is missing). Re-run after adding artwork:
//   npm i --no-save sharp && node scripts/make-webp.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
sharp.cache(false);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/assets/images');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

let made = 0, saved = 0;
for (const file of walk(root)) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  const out = file.replace(/\.(jpe?g|png)$/i, '.webp');
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(file).mtimeMs) continue;
  const input = fs.readFileSync(file);
  const png = /\.png$/i.test(file);
  await sharp(input).webp(png ? { quality: 90, alphaQuality: 90 } : { quality: 82, effort: 5 }).toFile(out);
  saved += input.length - fs.statSync(out).size;
  made++;
}
console.log(`webp: ${made} created, ${(saved / 1024 / 1024).toFixed(1)} MB smaller than the originals`);

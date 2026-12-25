import multer from 'multer';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Request } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const uploadRoot = resolve(process.cwd(), env.UPLOAD_DIR);

/** On Vercel (or anywhere a Blob token is set) uploads go to Vercel Blob; otherwise to the local disk. */
export const useBlobStorage = !!process.env.BLOB_READ_WRITE_TOKEN;
if (!useBlobStorage) mkdirSync(uploadRoot, { recursive: true });

const EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const MAX_BYTES = 5 * 1024 * 1024;
const newName = (mimetype: string) => randomBytes(16).toString('hex') + EXT[mimetype];

/**
 * Multer storage engine that streams each file to Vercel Blob and records its public URL in
 * `file.path`, so controllers stay the same (they call `fileUrl(file)`).
 */
const blobStorage: multer.StorageEngine = {
  _handleFile(_req: Request, file, cb) {
    const chunks: Buffer[] = [];
    let size = 0;
    file.stream.on('data', (c: Buffer) => {
      size += c.length;
      chunks.push(c);
    });
    file.stream.on('error', cb);
    file.stream.on('end', () => {
      const filename = newName(file.mimetype);
      import('@vercel/blob')
        .then(({ put }) => put(`uploads/${filename}`, Buffer.concat(chunks), { access: 'public', contentType: file.mimetype }))
        .then((blob) => cb(null, { filename, path: blob.url, size }))
        .catch((e: unknown) => cb(e as Error));
    });
  },
  _removeFile(_req: Request, file, cb) {
    import('@vercel/blob')
      .then(({ del }) => del(file.path))
      .then(() => cb(null))
      .catch(() => cb(null));
  },
};

export const imageUpload = multer({
  storage: useBlobStorage
    ? blobStorage
    : multer.diskStorage({
        destination: uploadRoot,
        filename: (_req, file, cb) => cb(null, newName(file.mimetype)),
      }),
  limits: { fileSize: MAX_BYTES, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (EXT[file.mimetype]) cb(null, true);
    else cb(new ApiError(415, 'UNSUPPORTED_MEDIA', 'Only JPG, PNG, WebP or GIF images are allowed'));
  },
});

/** Public URL of an uploaded file: the Blob URL in production, `/uploads/<name>` locally. */
export const fileUrl = (file?: Express.Multer.File) => {
  if (!file) return undefined;
  return /^https?:\/\//.test(file.path ?? '') ? file.path : `/uploads/${file.filename}`;
};

import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Единственный модуль, который знает, где лежат файлы.
// При переезде на MinIO/S3 меняется только он.
export const UPLOAD_DIR = path.join(import.meta.dirname, '../../uploads');
const PUBLIC_PATH = '/api/uploads';

export async function ensureUploadDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

export async function saveFile(key: string, data: Buffer) {
  await writeFile(path.join(UPLOAD_DIR, key), data);
}

export async function deleteFile(key: string) {
  await rm(path.join(UPLOAD_DIR, key), { force: true });
}

export function getFileUrl(key: string) {
  return `${PUBLIC_PATH}/${key}`;
}

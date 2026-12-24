import { createHash } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { BadRequestError } from '../lib/errors.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_WIDTH = 1080;
const MAX_HEIGHT = 10_000; // формат WebP не поддерживает стороны больше 16383 px
const MAX_INPUT_PIXELS = 60_000_000; // защита от «декомпрессионных бомб»

export type ProcessedImage = Awaited<ReturnType<typeof processImage>>;

// Проверяет картинку и приводит её к WebP. Метаданные (EXIF, GPS) sharp удаляет сам.
export async function processImage(buffer: Buffer) {
  // Тип определяем по содержимому: имя файла и Content-Type присылает клиент, их легко подделать
  const type = await fileTypeFromBuffer(buffer);
  if (!type || !ALLOWED_TYPES.has(type.mime)) {
    throw new BadRequestError('Only JPEG, PNG, WebP and GIF images are allowed');
  }

  try {
    const { data, info } = await sharp(buffer, {
      animated: true,
      autoOrient: true, // повернуть фото с телефона по EXIF
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .resize({ width: MAX_WIDTH, height: MAX_HEIGHT, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });

    return {
      data,
      width: info.width,
      // У анимации height — сумма высот всех кадров, а pageHeight — высота одного
      height: info.pageHeight ?? info.height,
      hash: createHash('sha256').update(buffer).digest('hex'),
    };
  } catch (err) {
    throw new BadRequestError('Image is corrupted or too large', { cause: err });
  }
}

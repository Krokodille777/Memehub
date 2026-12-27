import { MAX_IMAGE_SIZE } from '@memehub/shared';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { BadRequestError, PayloadTooLargeError } from '../lib/errors.js';

const parseImage = multer({
  storage: multer.memoryStorage(), // файл остаётся в памяти, дальше его обработает sharp
  limits: { fileSize: MAX_IMAGE_SIZE, files: 1, fields: 10 },
}).single('image');

function toUploadError(err: unknown) {
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? new PayloadTooLargeError(`Image must be at most ${MAX_IMAGE_SIZE / 1024 / 1024} MB`)
      : new BadRequestError(err.message);
  }
  // Обычная Error означает повреждённую форму: оборванный запрос, нет boundary
  return new BadRequestError('Malformed upload');
}

export function uploadImage(req: Request, res: Response, next: NextFunction) {
  parseImage(req, res, (err: unknown) => {
    if (err) {
      next(toUploadError(err));
    } else {
      next();
    }
  });
}

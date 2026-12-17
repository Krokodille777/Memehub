import { AppError } from '../lib/errors.js';
import type { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger.js';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, _res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    logger.warn(err);
    _res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  } else if (err instanceof ZodError) {
    logger.warn(err);
    const details = err.issues.map((e) => ({
      path: e.path.join('.'),
      message: e.message,
    }));
    _res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: details,
      },
    });
  } else {
    logger.error(err);
    _res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  }
}

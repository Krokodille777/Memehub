import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { AppError, TooManyRequestsError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

interface ErrorResponse {
  status: number;
  code: string;
  message: string;
  details?: { path: string; message: string }[];
  retryAfter?: number;
}

// Ошибки самого Express: битый JSON, слишком большое тело, некорректный URL
function isHttpClientError(err: unknown): err is Error & { status: number } {
  return (
    err instanceof Error &&
    'status' in err &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500
  );
}

function toErrorResponse(err: unknown): ErrorResponse {
  if (err instanceof TooManyRequestsError) {
    return {
      status: err.statusCode,
      code: err.code,
      message: err.message,
      retryAfter: err.retryAfter,
    };
  }

  if (err instanceof AppError) {
    return { status: err.statusCode, code: err.code, message: err.message };
  }

  if (err instanceof ZodError) {
    return {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  // P2002 — нарушение уникальности: например, повторная жалоба на тот же мем
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    return { status: 409, code: 'CONFLICT', message: 'Resource already exists' };
  }

  if (isHttpClientError(err)) {
    return { status: err.status, code: 'BAD_REQUEST', message: err.message };
  }

  return {
    status: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
  };
}

// Единый формат ответа: { error: { code, message, details?, retryAfter? } }
export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction) {
  const { status, ...error } = toErrorResponse(err);

  if (status >= 500) {
    logger.error(err);
  } else {
    logger.warn(err);
  }

  // Ответ уже начал отправляться — изменить его нельзя, соединение закроет Express
  if (res.headersSent) {
    next(err);
    return;
  }

  if (error.retryAfter !== undefined) {
    res.set('Retry-After', String(error.retryAfter));
  }
  res.status(status).json({ error });
}

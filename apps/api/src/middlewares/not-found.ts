import type { Request, Response } from 'express';
import { NotFoundError } from '../lib/errors.js';

export function notFound(req: Request, _res: Response) {
  throw new NotFoundError(`Cannot ${req.method} ${req.originalUrl}`);
}

import type { NextFunction, Request, Response } from 'express';
import type { Role } from '../generated/prisma/client.js';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';
import { getPublicUser } from '../services/auth.service.js';

async function loadSessionUser(req: Request) {
  const { userId } = req.session;
  return userId ? await getPublicUser(userId) : null;
}

// Для публичных страниц: пользователь подгружается, если он вошёл
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  req.user = (await loadSessionUser(req)) ?? undefined;
  next();
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const user = await loadSessionUser(req);
  // Нет сессии или пользователь уже удалён
  if (!user) {
    throw new UnauthorizedError('Authentication required');
  }

  req.user = user;
  next();
}

// Ставить только ПОСЛЕ requireAuth: requireAuth, requireRole('ADMIN')
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError('Insufficient permissions');
    }
    next();
  };
}

import { loginSchema, registerSchema } from '@memehub/shared';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { SESSION_COOKIE } from '../middlewares/session.js';
import { loginLimit, registerLimit } from '../middlewares/rate-limit.js';
import { requireAuth } from '../middlewares/require-auth.js';
import { login, register } from '../services/auth.service.js';

export const authRouter = Router();

authRouter.post('/register', registerLimit.middleware, registerHandler);
authRouter.post('/login', loginLimit.middleware, loginHandler);
authRouter.post('/logout', logoutHandler);
authRouter.get('/me', requireAuth, meHandler);

// express-session работает на колбэках — оборачиваем в Promise,
// чтобы Express 5 сам передавал ошибки в errorHandler
function regenerateSession(req: Request) {
  return new Promise<void>((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function destroySession(req: Request) {
  return new Promise<void>((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
}

async function registerHandler(req: Request, res: Response) {
  const input = registerSchema.parse(req.body);
  const user = await register(input);

  await regenerateSession(req);
  req.session.userId = user.id;

  res.status(201).json(user);
}

async function loginHandler(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);
  const user = await login(input);
  await loginLimit.reset(req); // опечатки перед удачным входом не считаются

  await regenerateSession(req);
  req.session.userId = user.id;

  res.json(user);
}

async function logoutHandler(req: Request, res: Response) {
  await destroySession(req);
  res.clearCookie(SESSION_COOKIE);
  res.status(204).end();
}

function meHandler(req: Request, res: Response) {
  // requireAuth уже проверил сессию и загрузил пользователя
  res.json(req.user);
}

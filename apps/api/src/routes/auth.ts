import { Router } from "express";
import type { Request, Response } from "express";
import { registerSchema, loginSchema } from "@memehub/shared";
import { register, login } from "../services/auth.service.js";
import { requireAuth } from "../middlewares/require-auth.js";

export const authRouter = Router();
authRouter.post("/register", registerHandler);
authRouter.post("/login", loginHandler);
authRouter.post("/logout", logoutHandler);
authRouter.get("/me", requireAuth, meHandler);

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

export async function registerHandler(req: Request, res: Response) {
    const input = registerSchema.parse(req.body);
    const user = await register(input);

    await regenerateSession(req);
    req.session.userId = user.id;

    res.status(201).json(user);
}

export async function loginHandler(req: Request, res: Response) {
    const input = loginSchema.parse(req.body);
    const user = await login(input);

    await regenerateSession(req);
    req.session.userId = user.id;

    res.status(200).json(user);
}

export async function logoutHandler(req: Request, res: Response) {
    await destroySession(req);
    res.clearCookie("sid");
    res.status(204).end();
}

export function meHandler(req: Request, res: Response) {
    // requireAuth уже проверил сессию и загрузил пользователя
    res.json(req.user);
}

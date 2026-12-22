import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";
import { UnauthorizedError, ForbiddenError } from "../lib/errors.js";
import { publicUserSelect } from "../services/auth.service.js";
import type { Role } from "../generated/prisma/client.js";

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const userId = req.session.userId;
    if (!userId) {
        throw new UnauthorizedError("Authentication required");
    }

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: publicUserSelect,
    });
    // Сессия есть, а пользователя уже нет (например, аккаунт удалён)
    if (!user) {
        throw new UnauthorizedError("Authentication required");
    }

    req.user = user;
    next();
}

// Ставить только ПОСЛЕ requireAuth: requireAuth, requireRole('ADMIN')
export function requireRole(...roles: Role[]) {
    return (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user) {
            throw new UnauthorizedError("Authentication required");
        }
        if (!roles.includes(req.user.role)) {
            throw new ForbiddenError("Insufficient permissions");
        }
        next();
    };
}

import type { RegisterInput, LoginInput } from "@memehub/shared";
import { prisma } from "../lib/prisma.js";
import { ConflictError, UnauthorizedError } from "../lib/errors.js";
import argon2 from "argon2";
import type { Prisma } from "../generated/prisma/client.js";

export const publicUserSelect = {
    id: true,
    username: true,
    email: true,
    role: true,
    avatarUrl: true,
    createdAt: true,
} as const satisfies Prisma.UserSelect;



export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

export async function register(input: RegisterInput) {
    // Check if username or email already exists in the database
    const existingUser = await prisma.user.findFirst({
        where: {
            OR: [
                { username: input.username },
                { email: input.email },
            ]
        }
    });
    if (existingUser) {
        throw new ConflictError("Username or email already exists");
    }

    const passwordHash = await argon2.hash(input.password);
    // Поля перечислены явно: в input есть пароль в открытом виде, он не должен попасть в БД
    return await prisma.user.create({
        data: { username: input.username, email: input.email, passwordHash },
        select: publicUserSelect,
    });
}

export async function login(input: LoginInput) {
    const user = await prisma.user.findUnique({
        where: { email: input.email },
        select: { ...publicUserSelect, passwordHash: true }
    });
    if (!user) {
        throw new UnauthorizedError("Invalid email or password");
    }
    const isPasswordValid = await argon2.verify(user.passwordHash, input.password);
    if (!isPasswordValid) {
        throw new UnauthorizedError("Invalid email or password");
    }

    // Отделяем хэш, чтобы он не ушёл клиенту
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
}



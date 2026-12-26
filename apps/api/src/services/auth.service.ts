import { randomUUID } from 'node:crypto';
import type { LoginInput, RegisterInput } from '@memehub/shared';
import argon2 from 'argon2';
import type { Prisma } from '../generated/prisma/client.js';
import { ConflictError, UnauthorizedError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { escapeLike } from '../lib/sql.js';

const publicUserSelect = {
  id: true,
  username: true,
  email: true,
  role: true,
  avatarUrl: true,
  createdAt: true,
} as const satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

export async function getPublicUser(id: number) {
  return await prisma.user.findUnique({ where: { id }, select: publicUserSelect });
}

export async function register(input: RegisterInput) {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        // Без учёта регистра, чтобы нельзя было выдать себя за admin, назвавшись Admin
        { username: { equals: escapeLike(input.username), mode: 'insensitive' } },
        { email: input.email },
      ],
    },
    select: { id: true },
  });
  if (existingUser) {
    throw new ConflictError('Username or email already exists');
  }

  const passwordHash = await argon2.hash(input.password);
  // Поля перечислены явно: в input есть пароль в открытом виде, он не должен попасть в БД
  return await prisma.user.create({
    data: { username: input.username, email: input.email, passwordHash },
    select: publicUserSelect,
  });
}

// Не подходит ни к одному паролю. С ним вход по неизвестной почте длится столько же,
// сколько по известной, и время ответа не выдаёт, кто зарегистрирован
const dummyHash = argon2.hash(randomUUID());

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUserSelect, passwordHash: true },
  });
  const hash = user?.passwordHash ?? (await dummyHash);
  const isPasswordValid = await argon2.verify(hash, input.password);
  if (!user || !isPasswordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  // Отделяем хэш, чтобы он не ушёл клиенту
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

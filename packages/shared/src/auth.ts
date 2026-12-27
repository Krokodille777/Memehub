import { z } from 'zod';

// Нижний регистр, чтобы User@mail.com и user@mail.com были одним аккаунтом
const emailSchema = z.email().max(255).toLowerCase();

export const registerSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9_]+$/, {
      error: 'Username can only contain letters, numbers, and underscores',
    }),
  email: emailSchema,
  // Пароль в открытом виде — хэшируется только в сервисе на бэкенде
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: emailSchema,
  // Минимальную длину при входе не проверяем: правила могли поменяться после регистрации
  password: z.string().min(1).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

import { z } from 'zod';

export const registerSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9_]+$/, {
      message: 'Username can only contain letters, numbers, and underscores',
    }),
  email: z.email(),
  // Пароль в открытом виде — хэшируется только в сервисе на бэкенде
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.email(),
  // При входе длину не проверяем: правила могли поменяться после регистрации
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;

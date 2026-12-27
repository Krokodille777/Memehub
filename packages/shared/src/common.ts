import { z } from 'zod';

// Максимум для INTEGER в PostgreSQL: большее число уронило бы запрос к БД
const MAX_INT32 = 2_147_483_647;

// coerce: параметры URL и поля multipart-форм всегда приходят строками
export const idSchema = z.coerce.number().int().positive().max(MAX_INT32);

export const paginationSchema = z.object({
  // Клиент не вычисляет курсор сам, а передаёт nextCursor из прошлого ответа
  cursor: idSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type PaginationQuery = z.infer<typeof paginationSchema>;

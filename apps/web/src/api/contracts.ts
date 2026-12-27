import { z } from 'zod';

// Форма ответов бэкенда. Каждый ответ проверяется этими схемами, поэтому расхождение
// с API сразу даёт понятную ошибку, а не undefined где-то в компоненте.
// Правила для запросов берутся из @memehub/shared — они общие с бэкендом.

const authorSchema = z.object({
  username: z.string(),
  avatarUrl: z.string().nullable(),
});

export const userSchema = z.object({
  id: z.number(),
  username: z.string(),
  email: z.string(),
  role: z.enum(['USER', 'MODERATOR', 'ADMIN']),
  avatarUrl: z.string().nullable(),
  createdAt: z.string(),
});

export const categoriesSchema = z.array(
  z.object({ id: z.number(), slug: z.string(), name: z.string() }),
);

const voteValueSchema = z.literal([1, -1, 0]);

export const memeSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string(),
  width: z.number(),
  height: z.number(),
  score: z.number(),
  commentsCount: z.number(),
  createdAt: z.string(),
  author: authorSchema,
  category: z.object({ slug: z.string(), name: z.string() }),
  tags: z.array(z.string()),
  myVote: voteValueSchema,
});

export const commentSchema = z.object({
  id: z.number(),
  content: z.string(),
  createdAt: z.string(),
  author: authorSchema,
});

export const memePageSchema = z.object({
  items: z.array(memeSchema),
  nextCursor: z.number().nullable(),
});

export const commentPageSchema = z.object({
  items: z.array(commentSchema),
  nextCursor: z.number().nullable(),
});

export const voteResultSchema = z.object({ score: z.number(), myVote: voteValueSchema });

export const errorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
    retryAfter: z.number().optional(),
  }),
});

export type User = z.infer<typeof userSchema>;
export type Category = z.infer<typeof categoriesSchema>[number];
export type Meme = z.infer<typeof memeSchema>;
export type MemePage = z.infer<typeof memePageSchema>;
export type Comment = z.infer<typeof commentSchema>;
export type CommentPage = z.infer<typeof commentPageSchema>;

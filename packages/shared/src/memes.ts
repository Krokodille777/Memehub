import { z } from 'zod';
import { idSchema, paginationSchema } from './common.js';

export const SORT_OPTIONS = ['new', 'top', 'hot'] as const;
export const PERIOD_OPTIONS = ['day', 'week', 'month', 'all'] as const;

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;

// "Cats, #funny, cats" → ['cats', 'funny']. Решётку перед тегом рисует интерфейс
function parseTags(value: string): string[] {
  const tags = value
    .split(',')
    .map((tag) => tag.trim().replace(/^#+/, '').trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(tags)];
}

export const createMemeSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((value) => value || undefined), // пустое поле формы = описания нет
  categoryId: idSchema,
  tags: z
    .string()
    .default('')
    .transform(parseTags)
    .pipe(z.array(z.string().max(MAX_TAG_LENGTH)).max(MAX_TAGS)),
});

export const feedQuerySchema = paginationSchema.extend({
  category: z.string().trim().min(1).max(50).optional(),
  tag: z.string().trim().toLowerCase().min(1).max(MAX_TAG_LENGTH).optional(),
  author: z.string().trim().min(1).max(32).optional(),
  q: z.string().trim().min(2).max(100).optional(),
  sort: z.enum(SORT_OPTIONS).default('new'),
  period: z.enum(PERIOD_OPTIONS).default('all'),
});

export type CreateMemeInput = z.infer<typeof createMemeSchema>;
export type FeedQuery = z.infer<typeof feedQuerySchema>;

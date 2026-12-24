import { z } from 'zod';

export const voteSchema = z.object({
  // 1 — лайк, -1 — дизлайк, 0 — убрать голос
  value: z.literal([1, -1, 0]),
});

export const commentSchema = z.object({
  content: z.string().trim().min(1).max(500),
});

export const reportSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});

export type VoteValue = z.infer<typeof voteSchema>['value'];

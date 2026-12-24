import { z } from "zod";

export const createMemeSchema = z.object({
    title: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    categoryId: z.coerce.number().int().positive(),
    tags: z.string().optional()
    .transform((s) => [... new Set(s ?? '').split(',').map((t))])
})
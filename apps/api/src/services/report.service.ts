import { prisma } from '../lib/prisma.js';
import { assertMemePublished } from './meme.service.js';

export async function createReport(memeId: number, userId: number, reason: string) {
  await assertMemePublished(memeId);
  // Повторная жалоба нарушит @@unique([memeId, userId]) — errorHandler вернёт 409
  return await prisma.report.create({
    data: { memeId, userId, reason },
    select: { id: true, status: true, createdAt: true },
  });
}

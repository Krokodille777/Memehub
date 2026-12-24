import type { VoteValue } from '@memehub/shared';
import { NotFoundError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

export async function setVote(memeId: number, userId: number, value: VoteValue) {
  return await prisma.$transaction(async (tx) => {
    // FOR UPDATE блокирует мем до конца транзакции: голоса за него идут по очереди,
    // и двойной клик не посчитается дважды
    const [meme] = await tx.$queryRaw<{ score: number }[]>`
      SELECT "score" FROM "Meme"
      WHERE "id" = ${memeId} AND "status" = 'PUBLISHED'
      FOR UPDATE
    `;
    if (!meme) {
      throw new NotFoundError('Meme not found');
    }

    const memeId_userId = { memeId, userId };
    const existingVote = await tx.vote.findUnique({ where: { memeId_userId } });
    const delta = value - (existingVote?.value ?? 0);
    if (delta === 0) {
      return { score: meme.score, myVote: value };
    }

    if (value === 0) {
      await tx.vote.delete({ where: { memeId_userId } });
    } else {
      await tx.vote.upsert({
        where: { memeId_userId },
        update: { value },
        create: { memeId, userId, value },
      });
    }

    const { score } = await tx.meme.update({
      where: { id: memeId },
      data: { score: { increment: delta } },
      select: { score: true },
    });
    return { score, myVote: value };
  });
}

import type { PaginationQuery } from '@memehub/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { NotFoundError } from '../lib/errors.js';
import { toPage } from '../lib/pagination.js';
import { assertOwnerOrModerator } from '../lib/permissions.js';
import { prisma } from '../lib/prisma.js';
import type { PublicUser } from './auth.service.js';
import { assertMemePublished } from './meme.service.js';

const commentSelect = {
  id: true,
  content: true,
  createdAt: true,
  user: { select: { username: true, avatarUrl: true } },
} as const satisfies Prisma.CommentSelect;

type CommentWithUser = Prisma.CommentGetPayload<{ select: typeof commentSelect }>;

// Для клиента user называется author — так же, как у мема
function toCommentDto({ user, ...comment }: CommentWithUser) {
  return { ...comment, author: user };
}

export async function listComments(memeId: number, query: PaginationQuery) {
  await assertMemePublished(memeId);

  const comments = await prisma.comment.findMany({
    // Сравниваем id, а не ищем саму запись-курсор: её могли удалить, и список бы оборвался.
    // id растёт вместе со временем, поэтому порядок остаётся хронологическим
    where: { memeId, id: { gt: query.cursor } },
    orderBy: { id: 'asc' },
    take: query.limit + 1,
    select: commentSelect,
  });

  const { items, nextCursor } = toPage(comments, query.limit);
  return { items: items.map(toCommentDto), nextCursor };
}

export async function createComment(memeId: number, userId: number, content: string) {
  await assertMemePublished(memeId);

  const [comment] = await prisma.$transaction([
    prisma.comment.create({ data: { memeId, userId, content }, select: commentSelect }),
    prisma.meme.update({ where: { id: memeId }, data: { commentsCount: { increment: 1 } } }),
  ]);
  return toCommentDto(comment);
}

export async function deleteComment(id: number, user: PublicUser) {
  const comment = await prisma.comment.findUnique({
    where: { id },
    select: { userId: true, memeId: true },
  });
  if (!comment) {
    throw new NotFoundError('Comment not found');
  }
  assertOwnerOrModerator(user, comment.userId);

  await prisma.$transaction(async (tx) => {
    // count = 0, если комментарий только что удалил параллельный запрос:
    // тогда уменьшать счётчик второй раз нельзя
    const { count } = await tx.comment.deleteMany({ where: { id } });
    if (count === 0) {
      throw new NotFoundError('Comment not found');
    }
    await tx.meme.update({
      where: { id: comment.memeId },
      data: { commentsCount: { decrement: 1 } },
    });
  });
}

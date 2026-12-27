import { randomUUID } from 'node:crypto';
import type { CreateMemeInput, FeedQuery } from '@memehub/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { toPage } from '../lib/pagination.js';
import { assertOwnerOrModerator } from '../lib/permissions.js';
import { prisma } from '../lib/prisma.js';
import { escapeLike } from '../lib/sql.js';
import { deleteFile, getFileUrl, saveFile } from '../lib/storage.js';
import type { PublicUser } from './auth.service.js';
import { processImage } from './image.service.js';
import type { ProcessedImage } from './image.service.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const PERIOD_MS = { day: DAY_MS, week: 7 * DAY_MS, month: 30 * DAY_MS };

// Рейтинг hot считается среди стольких последних мемов
const HOT_CANDIDATES = 500;

const ANONYMOUS_ID = -1; // такого пользователя нет, поэтому голосов у него не найдётся

function memeInclude(viewerId = ANONYMOUS_ID) {
  return {
    author: { select: { username: true, avatarUrl: true } },
    category: { select: { slug: true, name: true } },
    tags: { select: { tag: { select: { slug: true } } } },
    votes: { where: { userId: viewerId }, select: { value: true } },
  } as const satisfies Prisma.MemeInclude;
}

type MemeWithRelations = Prisma.MemeGetPayload<{ include: ReturnType<typeof memeInclude> }>;

// Явный список полей: служебные fileHash, status и authorId клиенту не уходят
function toMemeDto(meme: MemeWithRelations) {
  return {
    id: meme.id,
    title: meme.title,
    description: meme.description,
    imageUrl: getFileUrl(meme.imageKey),
    width: meme.width,
    height: meme.height,
    score: meme.score,
    commentsCount: meme.commentsCount,
    createdAt: meme.createdAt,
    author: meme.author,
    category: meme.category,
    tags: meme.tags.map(({ tag }) => tag.slug),
    myVote: meme.votes[0]?.value ?? 0,
  };
}

export async function createMeme(authorId: number, input: CreateMemeInput, file: Buffer) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    throw new BadRequestError('Unknown category');
  }

  const image = await processImage(file);
  const imageKey = `${randomUUID()}.webp`;
  await saveFile(imageKey, image.data);

  const memeId = await insertMeme(authorId, input, imageKey, image).catch(async (err: unknown) => {
    await deleteFile(imageKey); // не оставляем файл без записи в БД
    throw err;
  });
  return await getMeme(memeId, authorId);
}

async function insertMeme(
  authorId: number,
  input: CreateMemeInput,
  imageKey: string,
  image: ProcessedImage,
) {
  const [, meme] = await prisma.$transaction([
    // skipDuplicates: существующие теги пропускаются, даже если их создают одновременно
    prisma.tag.createMany({
      data: input.tags.map((tag) => ({ slug: tag, name: tag })),
      skipDuplicates: true,
    }),
    prisma.meme.create({
      data: {
        title: input.title,
        description: input.description,
        imageKey,
        width: image.width,
        height: image.height,
        mimeType: 'image/webp',
        fileHash: image.hash,
        author: { connect: { id: authorId } },
        category: { connect: { id: input.categoryId } },
        tags: { create: input.tags.map((slug) => ({ tag: { connect: { slug } } })) },
      },
      select: { id: true },
    }),
  ]);
  return meme.id;
}

export async function assertMemePublished(id: number) {
  const meme = await prisma.meme.findFirst({
    where: { id, status: 'PUBLISHED' },
    select: { id: true },
  });
  if (!meme) {
    throw new NotFoundError('Meme not found');
  }
}

export async function getMeme(id: number, viewerId?: number) {
  const meme = await prisma.meme.findFirst({
    where: { id, status: 'PUBLISHED' },
    include: memeInclude(viewerId),
  });
  if (!meme) {
    throw new NotFoundError('Meme not found');
  }
  return toMemeDto(meme);
}

// Мягкое удаление: запись остаётся в БД для модерации
export async function removeMeme(id: number, user: PublicUser) {
  const meme = await prisma.meme.findFirst({
    where: { id, status: 'PUBLISHED' },
    select: { authorId: true },
  });
  if (!meme) {
    throw new NotFoundError('Meme not found');
  }

  assertOwnerOrModerator(user, meme.authorId);
  await prisma.meme.update({ where: { id }, data: { status: 'REMOVED' } });
}

function buildFeedWhere(query: FeedQuery): Prisma.MemeWhereInput {
  const where: Prisma.MemeWhereInput = { status: 'PUBLISHED' };

  if (query.category) where.category = { slug: query.category };
  if (query.tag) where.tags = { some: { tag: { slug: query.tag } } };
  if (query.author) where.author = { username: query.author };
  if (query.q) where.title = { contains: escapeLike(query.q), mode: 'insensitive' };
  if (query.period !== 'all') {
    where.createdAt = { gte: new Date(Date.now() - PERIOD_MS[query.period]) };
  }
  return where;
}

export async function listMemes(query: FeedQuery, viewerId?: number) {
  const where = buildFeedWhere(query);
  if (query.sort === 'hot') {
    return await listHotMemes(where, query, viewerId);
  }

  // id вторым полем: без него мемы с одинаковым score перемешивались бы между страницами
  const orderBy: Prisma.MemeOrderByWithRelationInput[] =
    query.sort === 'top'
      ? [{ score: 'desc' }, { id: 'desc' }]
      : [{ createdAt: 'desc' }, { id: 'desc' }];

  const memes = await prisma.meme.findMany({
    // Сам курсор исключаем условием, а не через skip: 1. Если этот мем уже удалён, его нет
    // в выборке, и skip пропустил бы вместо него следующий
    where: { ...where, id: { not: query.cursor } },
    orderBy,
    take: query.limit + 1,
    ...(query.cursor && { cursor: { id: query.cursor } }),
    include: memeInclude(viewerId),
  });

  const { items, nextCursor } = toPage(memes, query.limit);
  return { items: items.map(toMemeDto), nextCursor };
}

// Чем больше голосов и чем свежее мем, тем он выше
function hotRank(meme: { score: number; createdAt: Date }, now: number) {
  const ageHours = (now - meme.createdAt.getTime()) / HOUR_MS;
  return meme.score / (ageHours + 2) ** 1.5;
}

// Рейтинг hot постоянно меняется, поэтому курсор здесь — смещение от начала списка, а не id
async function listHotMemes(where: Prisma.MemeWhereInput, query: FeedQuery, viewerId?: number) {
  const candidates = await prisma.meme.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: HOT_CANDIDATES,
    select: { id: true, score: true, createdAt: true },
  });

  const now = Date.now();
  const ranked = candidates.toSorted((a, b) => hotRank(b, now) - hotRank(a, now) || b.id - a.id);

  const start = query.cursor ?? 0;
  const end = start + query.limit;
  const pageIds = ranked.slice(start, end).map((meme) => meme.id);

  const memes = await prisma.meme.findMany({
    where: { id: { in: pageIds } },
    include: memeInclude(viewerId),
  });
  // БД не сохраняет порядок id из условия in — восстанавливаем его
  memes.sort((a, b) => pageIds.indexOf(a.id) - pageIds.indexOf(b.id));

  return { items: memes.map(toMemeDto), nextCursor: end < ranked.length ? end : null };
}

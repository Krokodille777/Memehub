import { readFile } from 'node:fs/promises';
import path from 'node:path';
import argon2 from 'argon2';
import { Role } from '../src/generated/prisma/client.js';
import { logger } from '../src/lib/logger.js';
import { prisma } from '../src/lib/prisma.js';
import { ensureUploadDir } from '../src/lib/storage.js';
import { createComment } from '../src/services/comment.service.js';
import { createMeme } from '../src/services/meme.service.js';
import { setVote } from '../src/services/vote.service.js';
import { SEED_MEMES } from './seed-memes.js';
import type { SeedMeme } from './seed-memes.js';

const IMAGES_DIR = path.join(import.meta.dirname, 'seed-images');
const HOUR_MS = 60 * 60 * 1000;
const COMMENT_INTERVAL_MS = 5 * 60 * 1000;

const CATEGORIES = [
  { slug: 'it', name: 'IT' },
  { slug: 'games', name: 'Games' },
  { slug: 'life', name: 'Life' },
  { slug: 'cats', name: 'Cats' },
  { slug: 'anime', name: 'Anime' },
  { slug: 'politics', name: 'Politics' },
  { slug: 'school', name: 'School' },
  { slug: 'science', name: 'Science' },
  { slug: 'movies', name: 'Movies' },
  { slug: 'other', name: 'Other' },
];

const USERS = [
  { username: 'admin', role: Role.ADMIN },
  { username: 'user1', role: Role.MODERATOR },
  ...[2, 3, 4, 5, 6, 7, 8].map((number) => ({ username: `user${number}`, role: Role.USER })),
];

async function seedCategories() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }
}

// Возвращает id по имени. Уже существующие аккаунты не меняются, их пароль остаётся прежним
async function seedUsers() {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error('Set SEED_PASSWORD in .env: it becomes the password of the seeded accounts');
  }
  const passwordHash = await argon2.hash(password);

  const ids = new Map<string, number>();
  for (const { username, role } of USERS) {
    const email = `${username}@example.com`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { username, email, passwordHash, role },
    });
    ids.set(username, user.id);
  }
  return ids;
}

// Мемы проходят через те же сервисы, что и настоящие: картинка обрабатывается,
// а счётчики голосов и комментариев сходятся с таблицами Vote и Comment
async function seedMeme(meme: SeedMeme, userIds: Map<string, number>) {
  const authorId = userIds.get(meme.author)!;
  const isSeeded = await prisma.meme.findFirst({ where: { authorId, title: meme.title } });
  if (isSeeded) return false;

  const category = await prisma.category.findUniqueOrThrow({ where: { slug: meme.category } });
  const image = await readFile(path.join(IMAGES_DIR, meme.image));
  const { title, description, tags } = meme;
  const { id } = await createMeme(
    authorId,
    { title, description, tags, categoryId: category.id },
    image,
  );
  // Разный возраст нужен, чтобы сортировки и фильтр по периоду давали разный результат
  const createdAt = new Date(Date.now() - meme.hoursAgo * HOUR_MS);
  await prisma.meme.update({ where: { id }, data: { createdAt } });

  const voterIds = [...userIds.values()].filter((userId) => userId !== authorId);
  for (const [index, voterId] of voterIds.slice(0, meme.upvotes + meme.downvotes).entries()) {
    await setVote(id, voterId, index < meme.upvotes ? 1 : -1);
  }

  for (const [index, { author, content }] of meme.comments.entries()) {
    const comment = await createComment(id, userIds.get(author)!, content);
    await prisma.comment.update({
      where: { id: comment.id },
      data: { createdAt: new Date(createdAt.getTime() + (index + 1) * COMMENT_INTERVAL_MS) },
    });
  }
  return true;
}

async function main() {
  await ensureUploadDir();
  await seedCategories();
  const userIds = await seedUsers();

  let created = 0;
  for (const meme of SEED_MEMES) {
    if (await seedMeme(meme, userIds)) created++;
  }
  logger.info(`Seed: ${created} memes added, ${SEED_MEMES.length - created} already existed`);
}

main()
  .catch((error: unknown) => {
    logger.error(error, 'Seed failed');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

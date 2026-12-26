import { randomInt, randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import sharp from 'sharp';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { redis } from '../src/lib/redis.js';
import { deleteFile, ensureUploadDir } from '../src/lib/storage.js';

export const PASSWORD = 'test-password';

const app = createApp();
const userIds: number[] = [];
const categoryIds: number[] = [];

// Короткое уникальное имя: тесты идут по рабочей базе и не должны задеть чужие данные
export const uniqueName = () => `t_${randomUUID().slice(0, 8)}`;

// Лимиты считаются по IP. У каждого клиента свой адрес, поэтому тесты не мешают друг другу
export function createClient() {
  const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
  return request.agent(app).set('X-Forwarded-For', ip);
}

export async function createUser() {
  const username = uniqueName();
  const user = await prisma.user.create({
    data: {
      username,
      email: `${username}@example.com`,
      passwordHash: await argon2.hash(PASSWORD),
    },
  });
  userIds.push(user.id);
  return user;
}

export async function signIn(email: string) {
  const client = createClient();
  await client.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return client;
}

export async function createCategory() {
  const slug = uniqueName();
  const category = await prisma.category.create({ data: { slug, name: slug } });
  categoryIds.push(category.id);
  return category;
}

// Запись без файла: для проверки ленты и голосов картинка не нужна
export async function insertMeme(authorId: number, categoryId: number, title = 'Test meme') {
  return await prisma.meme.create({
    data: {
      title,
      authorId,
      categoryId,
      imageKey: `${randomUUID()}.webp`,
      width: 10,
      height: 10,
      mimeType: 'image/webp',
      fileHash: randomUUID(),
    },
  });
}

export function createImage(width = 40, height = 30) {
  return sharp({ create: { width, height, channels: 3, background: '#1dc05a' } })
    .png()
    .toBuffer();
}

export const trackUser = (id: number) => userIds.push(id);

export async function setup() {
  await ensureUploadDir();
  await redis.connect();
}

export async function cleanup() {
  const memes = await prisma.meme.findMany({
    where: { authorId: { in: userIds } },
    select: { imageKey: true },
  });
  await Promise.all(memes.map(({ imageKey }) => deleteFile(imageKey)));
  // Мемы, голоса, комментарии и жалобы удаляются каскадом вслед за автором
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.category.deleteMany({ where: { id: { in: categoryIds } } });
  await Promise.all([prisma.$disconnect(), redis.close()]);
}

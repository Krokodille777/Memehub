import { MAX_IMAGE_SIZE } from '@memehub/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import {
  PASSWORD,
  cleanup,
  createCategory,
  createClient,
  createImage,
  createUser,
  insertMeme,
  setup,
  signIn,
  trackUser,
  uniqueName,
} from './helpers.js';

beforeAll(setup);
afterAll(cleanup);

describe('регистрация и вход', () => {
  it('создаёт аккаунт, сразу выполняет вход и не отдаёт хэш пароля', async () => {
    const client = createClient();
    const username = uniqueName();
    const { body } = await client
      .post('/api/auth/register')
      .send({ username, email: `${username}@example.com`, password: PASSWORD })
      .expect(201);
    trackUser(body.id);

    expect(body).toMatchObject({ username, role: 'USER' });
    expect(body).not.toHaveProperty('passwordHash');
    await client.get('/api/auth/me').expect(200);

    await client.post('/api/auth/logout').expect(204);
    await client.get('/api/auth/me').expect(401);
  });

  it('не даёт занять чужое имя, изменив регистр букв', async () => {
    const { username } = await createUser();
    await createClient()
      .post('/api/auth/register')
      .send({
        username: username.toUpperCase(),
        email: `${uniqueName()}@example.com`,
        password: PASSWORD,
      })
      .expect(409);
  });

  it('пять раз отвечает 401 на неверный пароль, на шестой — 429', async () => {
    const { email } = await createUser();
    const client = createClient();
    const statuses: number[] = [];
    for (let attempt = 1; attempt <= 6; attempt++) {
      const { status } = await client
        .post('/api/auth/login')
        .send({ email, password: 'wrong-password' });
      statuses.push(status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe('публикация мема', () => {
  it('сохраняет картинку и поля формы', async () => {
    const [user, category] = await Promise.all([createUser(), createCategory()]);
    const client = await signIn(user.email);
    const { body: meme } = await client
      .post('/api/memes')
      .field({ title: 'Понедельник', categoryId: category.id })
      .attach('image', await createImage(), 'meme.png')
      .expect(201);

    expect(meme).toMatchObject({ title: 'Понедельник', score: 0, width: 40, height: 30 });
    const image = await client.get(meme.imageUrl).expect(200);
    expect(image.headers['content-type']).toBe('image/webp');
  });

  it('отклоняет текстовый файл с расширением .jpg', async () => {
    const [user, category] = await Promise.all([createUser(), createCategory()]);
    const client = await signIn(user.email);
    await client
      .post('/api/memes')
      .field({ title: 'Fake', categoryId: category.id })
      .attach('image', Buffer.from('just text'), 'meme.jpg')
      .expect(400);
  });

  it('отклоняет файл больше 5 МБ', async () => {
    const [user, category] = await Promise.all([createUser(), createCategory()]);
    const client = await signIn(user.email);
    await client
      .post('/api/memes')
      .field({ title: 'Huge', categoryId: category.id })
      .attach('image', Buffer.alloc(MAX_IMAGE_SIZE + 1), 'meme.png')
      .expect(413);
  });

  it('гостю публиковать нельзя', async () => {
    await createClient().post('/api/memes').expect(401);
  });
});

describe('голоса', () => {
  it('смена «за» на «против» меняет рейтинг на −2, отмена возвращает 0', async () => {
    const [user, category] = await Promise.all([createUser(), createCategory()]);
    const meme = await insertMeme(user.id, category.id);
    const client = await signIn(user.email);
    const scores: number[] = [];
    for (const value of [1, -1, 0]) {
      const { body } = await client.put(`/api/memes/${meme.id}/vote`).send({ value }).expect(200);
      scores.push(body.score);
    }
    expect(scores).toEqual([1, -1, 0]);
  });

  it('20 одновременных одинаковых голосов считаются одним', async () => {
    const [user, category] = await Promise.all([createUser(), createCategory()]);
    const meme = await insertMeme(user.id, category.id);
    const client = await signIn(user.email);
    await Promise.all(
      Array.from({ length: 20 }, () =>
        client.put(`/api/memes/${meme.id}/vote`).send({ value: 1 }).expect(200),
      ),
    );
    const { score } = await prisma.meme.findUniqueOrThrow({ where: { id: meme.id } });
    expect(score).toBe(1);
  });
});

describe('жалобы, права и поиск', () => {
  it('вторая жалоба на тот же мем получает 409', async () => {
    const [user, category] = await Promise.all([createUser(), createCategory()]);
    const meme = await insertMeme(user.id, category.id);
    const client = await signIn(user.email);
    const report = () => client.post(`/api/memes/${meme.id}/report`).send({ reason: 'Это спам' });
    await report().expect(201);
    await report().expect(409);
  });

  it('чужой мем удалить нельзя, свой — можно', async () => {
    const [author, stranger, category] = await Promise.all([
      createUser(),
      createUser(),
      createCategory(),
    ]);
    const meme = await insertMeme(author.id, category.id);
    await (await signIn(stranger.email)).delete(`/api/memes/${meme.id}`).expect(403);
    await (await signIn(author.email)).delete(`/api/memes/${meme.id}`).expect(204);
    await createClient().get(`/api/memes/${meme.id}`).expect(404);
  });

  it('категория и поиск действуют вместе', async () => {
    const [user, cats, games] = await Promise.all([
      createUser(),
      createCategory(),
      createCategory(),
    ]);
    const expected = await insertMeme(user.id, cats.id, 'Кофе утром');
    await insertMeme(user.id, cats.id, 'Вечер');
    await insertMeme(user.id, games.id, 'Кофе и рейд');

    const { body } = await createClient()
      .get('/api/memes')
      .query({ category: cats.slug, q: 'кофе' })
      .expect(200);
    expect(body.items.map(({ id }: { id: number }) => id)).toEqual([expected.id]);
  });
});

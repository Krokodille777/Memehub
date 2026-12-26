import argon2 from 'argon2';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import {
  cleanup,
  createCategory,
  createClient,
  createUser,
  insertMeme,
  setup,
  signIn,
  uniqueName,
} from './helpers.js';

beforeAll(setup);
afterAll(cleanup);

const idsOf = (body: { items: { id: number }[] }) => body.items.map(({ id }) => id);

it('лента не теряет мем, если последний показанный успели удалить', async () => {
  const [user, category] = await Promise.all([createUser(), createCategory()]);
  const ids: number[] = [];
  for (let index = 0; index < 4; index++) ids.push((await insertMeme(user.id, category.id)).id);
  const [oldest, second, third, newest] = ids;

  const client = await signIn(user.email);
  const feed = { author: user.username, limit: 2 };
  const { body: firstPage } = await client.get('/api/memes').query(feed);
  expect(idsOf(firstPage)).toEqual([newest, third]);

  await client.delete(`/api/memes/${third}`).expect(204);
  const { body: nextPage } = await client
    .get('/api/memes')
    .query({ ...feed, cursor: firstPage.nextCursor });
  expect(idsOf(nextPage)).toEqual([second, oldest]);
});

it('комментарии не обрываются, если последний показанный успели удалить', async () => {
  const [user, category] = await Promise.all([createUser(), createCategory()]);
  const meme = await insertMeme(user.id, category.id);
  const client = await signIn(user.email);
  const url = `/api/memes/${meme.id}/comments`;
  const ids: number[] = [];
  for (const content of ['один', 'два', 'три']) {
    ids.push((await client.post(url).send({ content }).expect(201)).body.id);
  }

  const { body: firstPage } = await client.get(url).query({ limit: 2 });
  await client.delete(`/api/comments/${ids[1]}`).expect(204);
  const { body: nextPage } = await client
    .get(url)
    .query({ limit: 2, cursor: firstPage.nextCursor });
  expect(idsOf(nextPage)).toEqual([ids[2]]);
});

it('вход проверяет хэш и для неизвестной почты, чтобы время ответа её не выдавало', async () => {
  const verify = vi.spyOn(argon2, 'verify');
  await createClient()
    .post('/api/auth/login')
    .send({ email: `${uniqueName()}@example.com`, password: 'any-password' })
    .expect(401);
  expect(verify).toHaveBeenCalledOnce();
  verify.mockRestore();
});

import type { CreateMemeInput, LoginInput, RegisterInput, VoteValue } from '@memehub/shared';
import { ApiError, request, requestVoid } from './client';
import {
  categoriesSchema,
  commentPageSchema,
  commentSchema,
  memePageSchema,
  memeSchema,
  userSchema,
  voteResultSchema,
} from './contracts';
import type { FeedFilters } from '../lib/feed-filters';

export async function fetchMe(signal?: AbortSignal) {
  try {
    return await request('/auth/me', userSchema, { signal });
  } catch (error) {
    // 401 здесь не ошибка: пользователь просто не вошёл
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const signIn = (json: LoginInput) =>
  request('/auth/login', userSchema, { method: 'POST', json });

export const signUp = (json: RegisterInput) =>
  request('/auth/register', userSchema, { method: 'POST', json });

export const signOut = () => requestVoid('/auth/logout', { method: 'POST' });

export const fetchCategories = (signal?: AbortSignal) =>
  request('/categories', categoriesSchema, { signal });

export function fetchMemes(filters: FeedFilters, cursor: number | null, signal?: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (cursor !== null) params.set('cursor', String(cursor));
  return request(`/memes?${params}`, memePageSchema, { signal });
}

export const fetchMeme = (id: number, signal?: AbortSignal) =>
  request(`/memes/${id}`, memeSchema, { signal });

export function createMeme(input: CreateMemeInput, image: Blob) {
  const form = new FormData();
  form.set('title', input.title);
  form.set('categoryId', String(input.categoryId));
  form.set('tags', input.tags.join(','));
  if (input.description) form.set('description', input.description);
  form.set('image', image, 'meme');
  return request('/memes', memeSchema, { method: 'POST', form });
}

export const deleteMeme = (id: number) => requestVoid(`/memes/${id}`, { method: 'DELETE' });

export const voteMeme = (id: number, value: VoteValue) =>
  request(`/memes/${id}/vote`, voteResultSchema, { method: 'PUT', json: { value } });

export const reportMeme = (id: number, reason: string) =>
  requestVoid(`/memes/${id}/report`, { method: 'POST', json: { reason } });

export function fetchComments(memeId: number, cursor: number | null, signal?: AbortSignal) {
  const query = cursor === null ? '' : `?cursor=${cursor}`;
  return request(`/memes/${memeId}/comments${query}`, commentPageSchema, { signal });
}

export const createComment = (memeId: number, content: string) =>
  request(`/memes/${memeId}/comments`, commentSchema, { method: 'POST', json: { content } });

export const deleteComment = (id: number) => requestVoid(`/comments/${id}`, { method: 'DELETE' });

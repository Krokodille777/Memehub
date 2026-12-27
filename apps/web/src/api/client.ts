import type { z } from 'zod';
import { errorBodySchema } from './contracts';

interface ApiErrorInit {
  status: number;
  code: string;
  message: string;
  details?: { path: string; message: string }[];
  retryAfter?: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: { path: string; message: string }[];
  readonly retryAfter: number | undefined;

  constructor({ status, code, message, details = [], retryAfter }: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

const UNREACHABLE = {
  status: 0,
  code: 'UNREACHABLE',
  message: "Can't reach the Memehub server. Check your connection and try again.",
};

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  json?: unknown;
  form?: FormData;
  signal?: AbortSignal;
}

async function send(path: string, { method = 'GET', json, form, signal }: RequestOptions) {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      // Для FormData заголовок с boundary браузер выставляет сам
      headers: json === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: json === undefined ? form : JSON.stringify(json),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(UNREACHABLE);
  }

  if (!response.ok) throw await toApiError(response);
  return response;
}

async function toApiError(response: Response) {
  const body = errorBodySchema.safeParse(await response.json().catch(() => null));
  // Ответ не в формате API: значит, ответил прокси, а сам бэкенд недоступен
  if (!body.success) return new ApiError({ ...UNREACHABLE, status: response.status });
  return new ApiError({ status: response.status, ...body.data.error });
}

export async function request<T extends z.ZodType>(
  path: string,
  schema: T,
  options: RequestOptions = {},
): Promise<z.output<T>> {
  const response = await send(path, options);
  const result = schema.safeParse(await response.json().catch(() => null));
  if (!result.success) {
    // oxlint-disable-next-line no-console -- подсказка разработчику, какое поле разошлось с API
    console.error(`Unexpected response from ${path}`, result.error.issues);
    throw new ApiError({
      status: response.status,
      code: 'CONTRACT_MISMATCH',
      message: 'The server sent an unexpected answer. Reload the page to get the latest version.',
    });
  }
  return result.data;
}

// Для запросов, на которые бэкенд отвечает 204 или ответ не нужен
export async function requestVoid(path: string, options: RequestOptions) {
  await send(path, options);
}

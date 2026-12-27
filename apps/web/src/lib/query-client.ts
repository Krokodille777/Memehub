import { MutationCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/client';

export const queryKeys = {
  me: ['me'] as const,
  categories: ['categories'] as const,
  feeds: ['memes'] as const,
  meme: (id: number) => ['meme', id] as const,
  comments: (memeId: number) => ['comments', memeId] as const,
};

function shouldRetry(failureCount: number, error: Error) {
  // 4xx и несовпадение контракта повтор не исправит
  const isTemporary = error instanceof ApiError && (error.status === 0 || error.status >= 500);
  return isTemporary && failureCount < 2;
}

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: shouldRetry },
  },
  mutationCache: new MutationCache({
    onError: (error) => {
      // Сессия истекла, пока вкладка была открыта: шапка должна снова показать вход
      if (error instanceof ApiError && error.status === 401) {
        queryClient.setQueryData(queryKeys.me, null);
      }
    },
  }),
});

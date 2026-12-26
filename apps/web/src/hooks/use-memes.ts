import type { CreateMemeInput, VoteValue } from '@memehub/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type { Meme, MemePage } from '../api/contracts';
import {
  createMeme,
  deleteMeme,
  fetchCategories,
  fetchMeme,
  fetchMemes,
  reportMeme,
  voteMeme,
} from '../api/endpoints';
import { errorMessage } from '../lib/errors';
import type { FeedFilters } from '../lib/feed-filters';
import { queryKeys } from '../lib/query-client';
import { showToast } from '../lib/toast';

type FeedData = InfiniteData<MemePage, number | null>;

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: ({ signal }) => fetchCategories(signal),
    staleTime: Infinity,
  });
}

// Страницы hot сдвигаются, пока пользователь листает, и мем может прийти дважды
export function uniqueById<T extends { id: number }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

const selectMemes = (data: FeedData) => uniqueById(data.pages.flatMap((page) => page.items));

export function useFeed(filters: FeedFilters) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.feeds, filters],
    queryFn: ({ pageParam, signal }) => fetchMemes(filters, pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: selectMemes,
  });
}

function findInFeeds(queryClient: QueryClient, id: number) {
  return queryClient
    .getQueriesData<FeedData>({ queryKey: queryKeys.feeds })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.items) ?? [])
    .find((meme) => meme.id === id);
}

export function useMeme(id: number) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.meme(id),
    queryFn: ({ signal }) => fetchMeme(id, signal),
    // Из ленты мем открывается мгновенно, свежие данные подтягиваются следом
    placeholderData: () => findInFeeds(queryClient, id),
  });
}

// Один и тот же мем лежит в нескольких лентах и на своей странице — меняем его везде
export function patchMeme(queryClient: QueryClient, id: number, patch: (meme: Meme) => Meme) {
  queryClient.setQueryData<Meme>(queryKeys.meme(id), (meme) => meme && patch(meme));
  queryClient.setQueriesData<FeedData>(
    { queryKey: queryKeys.feeds },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.map((meme) => (meme.id === id ? patch(meme) : meme)),
        })),
      },
  );
}

function refreshMeme(queryClient: QueryClient, id: number) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.meme(id) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.feeds });
}

export function useVote(id: number) {
  const queryClient = useQueryClient();
  const mutationKey = ['vote', id];

  return useMutation({
    mutationKey,
    scope: { id: `vote-${id}` }, // быстрые клики уходят на сервер по очереди
    mutationFn: (value: VoteValue) => voteMeme(id, value),
    onMutate: (value) => {
      patchMeme(queryClient, id, (meme) => ({
        ...meme,
        score: meme.score + value - meme.myVote,
        myVote: value,
      }));
    },
    onSuccess: (result) => {
      // Если в очереди есть клик новее, его результат важнее этого
      if (queryClient.isMutating({ mutationKey }) === 1) {
        patchMeme(queryClient, id, (meme) => ({ ...meme, ...result }));
      }
    },
    onError: (error) => {
      showToast(errorMessage(error));
      refreshMeme(queryClient, id);
    },
  });
}

export function useCreateMeme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ input, image }: { input: CreateMemeInput; image: Blob }) =>
      createMeme(input, image),
    onSuccess: (meme) => {
      queryClient.setQueryData(queryKeys.meme(meme.id), meme);
      void queryClient.invalidateQueries({ queryKey: queryKeys.feeds });
    },
  });
}

export function useDeleteMeme(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteMeme(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.feeds }),
  });
}

export function useReportMeme(id: number) {
  return useMutation({ mutationFn: (reason: string) => reportMeme(id, reason) });
}

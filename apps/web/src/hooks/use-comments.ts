import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { InfiniteData } from '@tanstack/react-query';
import type { CommentPage } from '../api/contracts';
import { createComment, deleteComment, fetchComments } from '../api/endpoints';
import { queryKeys } from '../lib/query-client';
import { patchMeme, uniqueById } from './use-memes';

type CommentsData = InfiniteData<CommentPage, number | null>;

const selectComments = (data: CommentsData) =>
  uniqueById(data.pages.flatMap((page) => page.items)).toSorted((a, b) => a.id - b.id);

export function useComments(memeId: number) {
  return useInfiniteQuery({
    queryKey: queryKeys.comments(memeId),
    queryFn: ({ pageParam, signal }) => fetchComments(memeId, pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: selectComments,
  });
}

// Меняет закэшированные комментарии и счётчик у мема без повторной загрузки
function useUpdateComments(memeId: number) {
  const queryClient = useQueryClient();
  return (countDelta: number, update: (pages: CommentPage[]) => CommentPage[]) => {
    queryClient.setQueryData<CommentsData>(
      queryKeys.comments(memeId),
      (data) => data && { ...data, pages: update(data.pages) },
    );
    patchMeme(queryClient, memeId, (meme) => ({
      ...meme,
      commentsCount: Math.max(0, meme.commentsCount + countDelta),
    }));
  };
}

export function useCreateComment(memeId: number) {
  const updateComments = useUpdateComments(memeId);
  return useMutation({
    mutationFn: (content: string) => createComment(memeId, content),
    onSuccess: (comment) =>
      updateComments(1, (pages) =>
        pages.map((page, index) =>
          index === pages.length - 1 ? { ...page, items: [...page.items, comment] } : page,
        ),
      ),
  });
}

export function useDeleteComment(memeId: number) {
  const queryClient = useQueryClient();
  const updateComments = useUpdateComments(memeId);
  return useMutation({
    mutationFn: deleteComment,
    onSuccess: (_result, id) => {
      updateComments(-1, (pages) =>
        pages.map((page) => ({ ...page, items: page.items.filter((item) => item.id !== id) })),
      );
      // Удалённый комментарий мог быть курсором следующей страницы — получаем курсоры заново
      void queryClient.invalidateQueries({ queryKey: queryKeys.comments(memeId) });
    },
  });
}

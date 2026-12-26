import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMe, signIn, signOut, signUp } from '../api/endpoints';
import type { User } from '../api/contracts';
import { queryKeys } from '../lib/query-client';

export function useMe() {
  const { data, isPending } = useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => fetchMe(signal),
    staleTime: Infinity,
  });
  return { user: data ?? null, isPending };
}

// Мемы хранят myVote, поэтому при смене пользователя их нужно загрузить заново
function useSetUser() {
  const queryClient = useQueryClient();
  return (user: User | null) => {
    queryClient.setQueryData(queryKeys.me, user);
    void queryClient.invalidateQueries({ queryKey: queryKeys.feeds });
    void queryClient.invalidateQueries({ queryKey: ['meme'] });
  };
}

export function useSignIn() {
  return useMutation({ mutationFn: signIn, onSuccess: useSetUser() });
}

export function useSignUp() {
  return useMutation({ mutationFn: signUp, onSuccess: useSetUser() });
}

export function useSignOut() {
  const setUser = useSetUser();
  return useMutation({ mutationFn: signOut, onSuccess: () => setUser(null) });
}

export function canModerate(user: User | null, authorName: string) {
  return user !== null && (user.role !== 'USER' || user.username === authorName);
}

import { useLocation } from 'react-router';

// Только внутренние пути: иначе ссылка ?next=//evil.com увела бы на чужой сайт после входа
export function safeNext(next: string | null) {
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}

export const signInUrl = (next: string) => `/sign-in?next=${encodeURIComponent(next)}`;
export const signUpUrl = (next: string) => `/sign-up?next=${encodeURIComponent(next)}`;

export function useCurrentPath() {
  const { pathname, search } = useLocation();
  return pathname + search;
}

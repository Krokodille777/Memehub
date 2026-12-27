import { useSyncExternalStore } from 'react';

interface Toast {
  id: number;
  text: string;
}

const VISIBLE_MS = 5000;

let current: Toast | null = null;
let nextId = 1;
let timer: number | undefined;
const listeners = new Set<() => void>();

function set(toast: Toast | null) {
  current = toast;
  for (const listener of listeners) listener();
}

export function showToast(text: string) {
  window.clearTimeout(timer);
  set({ id: nextId++, text });
  timer = window.setTimeout(() => set(null), VISIBLE_MS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useToast = () => useSyncExternalStore(subscribe, () => current);

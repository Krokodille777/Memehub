import { useSyncExternalStore } from 'react';

const QUERIES = ['(min-width: 40rem)', '(min-width: 64rem)', '(min-width: 84rem)'].map((query) =>
  window.matchMedia(query),
);

function subscribe(listener: () => void) {
  for (const query of QUERIES) query.addEventListener('change', listener);
  return () => {
    for (const query of QUERIES) query.removeEventListener('change', listener);
  };
}

// От одной колонки на телефоне до четырёх на широком экране
export const useColumnCount = () =>
  useSyncExternalStore(subscribe, () => 1 + QUERIES.filter((query) => query.matches).length);

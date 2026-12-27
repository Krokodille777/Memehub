import { feedQuerySchema } from '@memehub/shared';
import type { FeedQuery } from '@memehub/shared';

export type FeedFilters = Omit<FeedQuery, 'cursor' | 'limit'>;

const filtersSchema = feedQuerySchema.omit({ cursor: true, limit: true });

const FILTER_KEYS = ['category', 'tag', 'author', 'q', 'sort', 'period'] as const;

// Адрес может отредактировать кто угодно, поэтому неверные параметры отбрасываются по одному,
// а остальные продолжают работать
export function parseFilters(params: URLSearchParams): FeedFilters {
  const raw: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value !== null && filtersSchema.shape[key].safeParse(value).success) raw[key] = value;
  }
  return filtersSchema.parse(raw);
}

export function feedUrl(filters: Partial<FeedFilters>) {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    const isDefault = (key === 'sort' && value === 'new') || (key === 'period' && value === 'all');
    if (value && !isDefault) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/memes?${query}` : '/memes';
}

import { PERIOD_OPTIONS, SORT_OPTIONS } from '@memehub/shared';
import { Link, useNavigate } from 'react-router';
import { useCategories } from '../hooks/use-memes';
import { feedUrl } from '../lib/feed-filters';
import type { FeedFilters } from '../lib/feed-filters';

const SORT_LABELS: Record<(typeof SORT_OPTIONS)[number], string> = {
  new: 'New',
  top: 'Top',
  hot: 'Hot',
};

const PERIOD_LABELS: Record<(typeof PERIOD_OPTIONS)[number], string> = {
  day: 'Today',
  week: 'This week',
  month: 'This month',
  all: 'All time',
};

const pillClass = (isActive: boolean) =>
  `rounded-full px-3 py-2 font-semibold whitespace-nowrap sm:px-4 transition-colors ${
    isActive ? 'bg-ink text-white' : 'hover:bg-line'
  }`;

export function FeedFilterBar({ filters }: { filters: FeedFilters }) {
  const navigate = useNavigate();
  const { data: categories = [] } = useCategories();

  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-3 sm:gap-x-6">
      <nav aria-label="Sort" className="flex rounded-full bg-white p-1">
        {SORT_OPTIONS.map((sort) => (
          <Link
            key={sort}
            to={feedUrl({ ...filters, sort })}
            aria-current={filters.sort === sort ? 'true' : undefined}
            className={pillClass(filters.sort === sort)}
          >
            {SORT_LABELS[sort]}
          </Link>
        ))}
      </nav>
      <select
        aria-label="Period"
        value={filters.period}
        onChange={(event) => {
          const period = PERIOD_OPTIONS.find((option) => option === event.target.value);
          void navigate(feedUrl({ ...filters, period }));
        }}
        className="h-12 rounded-full border-r-12 border-transparent bg-white pl-4 font-semibold"
      >
        {PERIOD_OPTIONS.map((period) => (
          <option key={period} value={period}>
            {PERIOD_LABELS[period]}
          </option>
        ))}
      </select>
      {/* Отдельная строка сразу, а не после загрузки категорий: иначе лента прыгала бы вниз.
          От 84rem всё помещается в одну строку */}
      <nav
        aria-label="Categories"
        className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-full sm:flex-wrap sm:px-0 min-[84rem]:w-auto"
      >
        <Link
          to={feedUrl({ ...filters, category: undefined })}
          aria-current={filters.category ? undefined : 'true'}
          className={pillClass(!filters.category)}
        >
          All
        </Link>
        {categories.map(({ slug, name }) => (
          <Link
            key={slug}
            to={feedUrl({ ...filters, category: slug })}
            aria-current={filters.category === slug ? 'true' : undefined}
            className={pillClass(filters.category === slug)}
          >
            {name}
          </Link>
        ))}
      </nav>
    </div>
  );
}

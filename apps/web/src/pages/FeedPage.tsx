import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { buttonStyles } from '../components/button-styles';
import { FeedFilterBar } from '../components/FeedFilterBar';
import { LoadMore } from '../components/LoadMore';
import { MemeGrid, MemeGridSkeleton } from '../components/MemeGrid';
import { Notice } from '../components/Notice';
import { useFeed } from '../hooks/use-memes';
import { errorMessage } from '../lib/errors';
import { textLang } from '../lib/format';
import { parseFilters } from '../lib/feed-filters';
import type { FeedFilters } from '../lib/feed-filters';

function feedTitle({ author, tag, q }: FeedFilters) {
  if (author) return `Memes by ${author}`;
  if (tag) return `#${tag}`;
  if (q) return `Memes with “${q}”`;
  return 'Memes';
}

export function FeedPage() {
  const [params] = useSearchParams();
  const filters = parseFilters(params);
  const title = feedTitle(filters);

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 pb-16 sm:px-8">
      <title>{`${title} | Memehub`}</title>
      <div className="mt-4 mb-4 flex flex-wrap items-baseline gap-x-5">
        <h1
          lang={textLang(title)}
          className="font-display text-6xl leading-none font-black break-words"
        >
          {title}
        </h1>
        {(filters.author || filters.tag || filters.q) && (
          <Link
            to="/memes"
            className="text-chroma-deep py-2 font-semibold underline underline-offset-3"
          >
            Show all memes
          </Link>
        )}
      </div>
      <FeedFilterBar filters={filters} />
      <Feed filters={filters} />
    </div>
  );
}

function Feed({ filters }: { filters: FeedFilters }) {
  const feed = useFeed(filters);
  const { fetchNextPage } = feed;
  const loadMore = useCallback(() => void fetchNextPage(), [fetchNextPage]);

  if (feed.isPending) return <MemeGridSkeleton />;

  if (!feed.data) {
    return (
      <Notice title="Memes didn’t load" text={errorMessage(feed.error)}>
        <button type="button" onClick={() => void feed.refetch()} className={buttonStyles.primary}>
          Try again
        </button>
      </Notice>
    );
  }

  if (feed.data.length === 0) {
    return (
      <Notice title="No memes here yet" text="Change the filters, or be the one who fills the gap.">
        <Link to="/create" className={buttonStyles.primary}>
          Post a meme
        </Link>
      </Notice>
    );
  }

  return (
    <>
      <MemeGrid memes={feed.data} />
      {feed.hasNextPage && (
        <LoadMore
          onLoad={loadMore}
          isLoading={feed.isFetching}
          error={feed.isFetchNextPageError ? feed.error : null}
        />
      )}
    </>
  );
}

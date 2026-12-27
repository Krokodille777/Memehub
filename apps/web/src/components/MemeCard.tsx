import { Link } from 'react-router';
import type { Meme } from '../api/contracts';
import { feedUrl } from '../lib/feed-filters';
import { downloadName, textLang, timeAgo } from '../lib/format';
import { CommentIcon, DownloadIcon } from './icons';
import { VoteControl } from './VoteControl';

// Очень длинные картинки в ленте обрезаются снизу, целиком они видны на странице мема
export const MAX_CARD_RATIO = 1.8;

// Подпись на белой плашке над картинкой — так выглядит сам формат мема
export function MemeCard({ meme }: { meme: Meme }) {
  const url = `/memes/${meme.id}`;
  const ratio = Math.min(meme.height / meme.width, MAX_CARD_RATIO);

  return (
    <article className="bg-white">
      <Link to={url} className="block">
        <h2
          lang={textLang(meme.title)}
          className="font-display px-4 pt-3 pb-3 text-3xl leading-[0.95] font-extrabold break-words"
        >
          {meme.title}
        </h2>
        <img
          src={meme.imageUrl}
          alt={meme.description ?? meme.title}
          loading="lazy"
          decoding="async"
          style={{ aspectRatio: `1 / ${ratio}` }}
          className="bg-line w-full object-cover object-top"
        />
      </Link>
      <div className="flex items-center px-2 py-1.5">
        <VoteControl meme={meme} />
        <Link
          to={`${url}#comments`}
          aria-label={`Comments: ${meme.commentsCount}`}
          className="hover:bg-mist ml-1 flex h-10 items-center gap-1.5 rounded-full px-3 font-bold tabular-nums"
        >
          <CommentIcon />
          {meme.commentsCount}
        </Link>
        <a
          href={meme.imageUrl}
          download={downloadName(meme.title)}
          aria-label={`Download ${meme.title}`}
          title="Download"
          className="hover:bg-mist ml-auto grid size-10 place-items-center rounded-full"
        >
          <DownloadIcon />
        </a>
      </div>
      <p className="text-muted px-4 pb-3 text-sm">
        <Link
          to={feedUrl({ author: meme.author.username })}
          className="font-semibold hover:underline"
        >
          {meme.author.username}
        </Link>{' '}
        in{' '}
        <Link
          to={feedUrl({ category: meme.category.slug })}
          className="font-semibold hover:underline"
        >
          {meme.category.name}
        </Link>
        , {timeAgo(meme.createdAt)}
      </p>
    </article>
  );
}

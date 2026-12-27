import { idSchema } from '@memehub/shared';
import { Link, useParams } from 'react-router';
import { ApiError } from '../api/client';
import type { Meme } from '../api/contracts';
import { Avatar } from '../components/Avatar';
import { buttonStyles } from '../components/button-styles';
import { Comments } from '../components/Comments';
import { DownloadIcon } from '../components/icons';
import { MemeActions } from '../components/MemeActions';
import { Notice } from '../components/Notice';
import { VoteControl } from '../components/VoteControl';
import { useMeme } from '../hooks/use-memes';
import { errorMessage } from '../lib/errors';
import { feedUrl } from '../lib/feed-filters';
import { downloadName, textLang, timeAgo } from '../lib/format';
import { NotFoundPage } from './NotFoundPage';

export function MemePage() {
  const id = idSchema.safeParse(useParams().id);
  return id.success ? <LoadedMeme key={id.data} id={id.data} /> : <NotFoundPage />;
}

function LoadedMeme({ id }: { id: number }) {
  const { data: meme, error, isPending, refetch } = useMeme(id);

  if (error instanceof ApiError && error.status === 404) {
    return (
      <Notice isPage title="This meme is gone" text="Its author or a moderator removed it.">
        <Link to="/memes" className={buttonStyles.primary}>
          See other memes
        </Link>
      </Notice>
    );
  }
  if (isPending) {
    return <div role="status" aria-label="Loading meme" className="flex-1" />;
  }
  if (!meme) {
    return (
      <Notice isPage title="The meme didn’t load" text={errorMessage(error)}>
        <button type="button" onClick={() => void refetch()} className={buttonStyles.primary}>
          Try again
        </button>
      </Notice>
    );
  }
  return <MemeView meme={meme} />;
}

function MemeView({ meme }: { meme: Meme }) {
  return (
    <div className="mx-auto grid w-full max-w-[1300px] items-start gap-6 px-4 pt-2 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <title>{`${meme.title} | Memehub`}</title>
      <article className="bg-white">
        <h1
          lang={textLang(meme.title)}
          className="font-display px-5 py-4 text-4xl leading-[0.95] font-extrabold break-words sm:text-5xl"
        >
          {meme.title}
        </h1>
        <img
          src={meme.imageUrl}
          width={meme.width}
          height={meme.height}
          alt={meme.description ?? meme.title}
          className="bg-line mx-auto h-auto max-w-full"
        />
        <div className="flex flex-wrap items-center gap-3 px-3 py-3">
          <VoteControl meme={meme} />
          <a
            href={meme.imageUrl}
            download={downloadName(meme.title)}
            className={`${buttonStyles.primary} ml-auto`}
          >
            <DownloadIcon />
            Download
          </a>
        </div>
      </article>

      <aside className="space-y-8 bg-white p-5">
        <div>
          <div className="flex items-center gap-3">
            <Avatar user={meme.author} className="size-11 text-lg" />
            <p>
              <Link
                to={feedUrl({ author: meme.author.username })}
                className="block font-bold hover:underline"
              >
                {meme.author.username}
              </Link>
              <span className="text-muted text-sm">
                Posted {timeAgo(meme.createdAt)} in{' '}
                <Link
                  to={feedUrl({ category: meme.category.slug })}
                  className="font-semibold hover:underline"
                >
                  {meme.category.name}
                </Link>
              </span>
            </p>
          </div>
          {meme.description && (
            <p lang={textLang(meme.description)} className="mt-4 break-words whitespace-pre-line">
              {meme.description}
            </p>
          )}
          {meme.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {meme.tags.map((tag) => (
                <li key={tag} lang={textLang(tag)} className="min-w-0">
                  <Link
                    to={feedUrl({ tag })}
                    className="bg-mist hover:bg-line block truncate rounded-full px-3 py-1 font-medium"
                  >
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3">
            <MemeActions meme={meme} />
          </div>
        </div>
        <Comments memeId={meme.id} count={meme.commentsCount} />
      </aside>
    </div>
  );
}

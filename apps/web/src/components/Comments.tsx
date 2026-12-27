import { commentSchema } from '@memehub/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import type { Comment } from '../api/contracts';
import { canModerate, useMe } from '../hooks/use-auth';
import { useComments, useCreateComment, useDeleteComment } from '../hooks/use-comments';
import { errorMessage } from '../lib/errors';
import { feedUrl } from '../lib/feed-filters';
import { textLang, timeAgo } from '../lib/format';
import { signInUrl, useCurrentPath } from '../lib/navigation';
import { showToast } from '../lib/toast';
import { Avatar } from './Avatar';
import { buttonStyles } from './button-styles';

export function Comments({ memeId, count }: { memeId: number; count: number }) {
  const comments = useComments(memeId);

  return (
    <section id="comments" className="scroll-mt-4">
      <h2 className="font-display mb-4 text-3xl leading-none font-extrabold">
        {count === 1 ? '1 comment' : `${count} comments`}
      </h2>
      <CommentForm memeId={memeId} />
      {comments.data && (
        <ul className="mt-6 space-y-5">
          {comments.data.map((comment) => (
            <CommentItem key={comment.id} comment={comment} memeId={memeId} />
          ))}
        </ul>
      )}
      {comments.error && (
        <p role="alert" className="text-danger mt-4 font-medium">
          {errorMessage(comments.error)}
        </p>
      )}
      {(comments.hasNextPage || comments.error) && (
        <button
          type="button"
          onClick={() => void (comments.data ? comments.fetchNextPage() : comments.refetch())}
          disabled={comments.isFetching}
          className={`${buttonStyles.ghost} mt-4`}
        >
          {comments.error ? 'Try again' : 'Show more comments'}
        </button>
      )}
    </section>
  );
}

function CommentForm({ memeId }: { memeId: number }) {
  const { user, isPending } = useMe();
  const path = useCurrentPath();
  const createComment = useCreateComment(memeId);
  const [content, setContent] = useState('');
  const parsed = commentSchema.safeParse({ content });

  if (isPending) return null;
  if (!user) {
    return (
      <p>
        <Link
          to={signInUrl(path)}
          className="text-chroma-deep font-semibold underline underline-offset-3"
        >
          Sign in
        </Link>{' '}
        to leave a comment.
      </p>
    );
  }

  function submit() {
    if (!parsed.success || createComment.isPending) return;
    createComment.mutate(parsed.data.content, { onSuccess: () => setContent('') });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <textarea
        aria-label="Your comment"
        placeholder="Say something funnier than the meme"
        rows={3}
        maxLength={500}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        className="border-ink/40 focus:border-ink placeholder:text-muted w-full rounded-lg border-2 p-3 outline-none"
      />
      {createComment.error && (
        <p role="alert" className="text-danger mb-2 font-medium">
          {errorMessage(createComment.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={!parsed.success || createComment.isPending}
        className={buttonStyles.primary}
      >
        Comment
      </button>
    </form>
  );
}

function CommentItem({ comment, memeId }: { comment: Comment; memeId: number }) {
  const { user } = useMe();
  const deleteComment = useDeleteComment(memeId);
  const { author } = comment;

  return (
    <li className="flex gap-3">
      <Avatar user={author} />
      <div className="min-w-0 flex-1">
        <p className="text-muted text-sm">
          <Link
            to={feedUrl({ author: author.username })}
            className="text-ink font-bold hover:underline"
          >
            {author.username}
          </Link>{' '}
          {timeAgo(comment.createdAt)}
        </p>
        <p lang={textLang(comment.content)} className="break-words whitespace-pre-line">
          {comment.content}
        </p>
        {canModerate(user, author.username) && (
          <button
            type="button"
            disabled={deleteComment.isPending}
            onClick={() =>
              deleteComment.mutate(comment.id, {
                onError: (error) => showToast(errorMessage(error)),
              })
            }
            className="text-muted hover:text-ink text-sm font-medium underline underline-offset-3"
          >
            Delete comment
          </button>
        )}
      </div>
    </li>
  );
}

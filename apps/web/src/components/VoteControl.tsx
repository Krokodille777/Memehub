import type { VoteValue } from '@memehub/shared';
import { useNavigate } from 'react-router';
import type { Meme } from '../api/contracts';
import { useMe } from '../hooks/use-auth';
import { useVote } from '../hooks/use-memes';
import { formatCount } from '../lib/format';
import { signInUrl, useCurrentPath } from '../lib/navigation';
import { DownIcon, UpIcon } from './icons';

const buttonClass = 'grid size-10 place-items-center rounded-full transition-colors';

export function VoteControl({ meme }: { meme: Meme }) {
  const { user } = useMe();
  const vote = useVote(meme.id);
  const navigate = useNavigate();
  const path = useCurrentPath();

  function handleVote(value: VoteValue) {
    if (!user) {
      void navigate(signInUrl(path));
      return;
    }
    vote.mutate(meme.myVote === value ? 0 : value); // повторный клик снимает голос
  }

  return (
    <div className="flex items-center" role="group" aria-label="Vote">
      <button
        type="button"
        aria-label="Upvote"
        aria-pressed={meme.myVote === 1}
        onClick={() => handleVote(1)}
        className={`${buttonClass} ${meme.myVote === 1 ? 'bg-chroma' : 'hover:bg-mist'}`}
      >
        <UpIcon />
      </button>
      <span className="min-w-8 text-center font-bold tabular-nums">{formatCount(meme.score)}</span>
      <button
        type="button"
        aria-label="Downvote"
        aria-pressed={meme.myVote === -1}
        onClick={() => handleVote(-1)}
        className={`${buttonClass} ${meme.myVote === -1 ? 'bg-tongue' : 'hover:bg-mist'}`}
      >
        <DownIcon />
      </button>
    </div>
  );
}

import { useRef } from 'react';
import { Link } from 'react-router';
import type { User } from '../api/contracts';
import { useSignOut } from '../hooks/use-auth';
import { errorMessage } from '../lib/errors';
import { feedUrl } from '../lib/feed-filters';
import { showToast } from '../lib/toast';
import { Avatar } from './Avatar';

const itemClass = 'hover:bg-mist block w-full rounded-lg px-3 py-2 text-left font-medium';

export function ProfileMenu({ user }: { user: User }) {
  const menuRef = useRef<HTMLDivElement>(null);
  const signOut = useSignOut();
  const close = () => menuRef.current?.hidePopover();

  function handleSignOut() {
    close();
    signOut.mutate(undefined, { onError: (error) => showToast(errorMessage(error)) });
  }

  // popover браузер сам закрывает по Escape и клику снаружи
  return (
    <div className="relative">
      <button
        type="button"
        popoverTarget="profile-menu"
        aria-label={`Profile: ${user.username}`}
        className="block rounded-full"
      >
        <Avatar user={user} className="border-ink size-11 border-2 text-lg" />
      </button>
      <div
        ref={menuRef}
        id="profile-menu"
        popover="auto"
        className="border-ink text-ink fixed inset-auto top-18 right-4 m-0 w-60 rounded-xl border-2 bg-white p-2 sm:right-8"
      >
        <p className="border-line mb-2 border-b px-3 pt-1 pb-3">
          <span className="block truncate font-bold">{user.username}</span>
          <span className="text-muted block truncate text-sm">{user.email}</span>
        </p>
        <Link to={feedUrl({ author: user.username })} onClick={close} className={itemClass}>
          My memes
        </Link>
        <Link to="/create" onClick={close} className={itemClass}>
          Post a meme
        </Link>
        <button type="button" onClick={handleSignOut} className={itemClass}>
          Sign out
        </button>
      </div>
    </div>
  );
}

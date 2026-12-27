import { Link, useNavigate, useSearchParams } from 'react-router';
import { useMe } from '../hooks/use-auth';
import { feedUrl, parseFilters } from '../lib/feed-filters';
import { signInUrl, signUpUrl, safeNext, useCurrentPath } from '../lib/navigation';
import { buttonStyles } from './button-styles';
import { PlusIcon, SearchIcon } from './icons';
import { ProfileMenu } from './ProfileMenu';

export function Header({ showSearch }: { showSearch: boolean }) {
  return (
    <header className="mx-auto flex w-full max-w-[1500px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-8 md:flex-nowrap">
      <Link to="/" className="font-display text-4xl leading-none font-black">
        Memehub
      </Link>
      {showSearch && <SearchForm />}
      <nav className="ml-auto flex items-center gap-1 sm:gap-2" aria-label="Main">
        {showSearch && (
          <Link to="/create" className={buttonStyles.primary}>
            <PlusIcon />
            <span className="max-sm:sr-only">Post a meme</span>
          </Link>
        )}
        <AccountActions isCompact={showSearch} />
      </nav>
    </header>
  );
}

// isCompact: рядом кнопка публикации, и на телефоне обе ссылки в строку не помещаются.
// Шапка переносилась бы и сдвигала ленту, поэтому остаётся вход: с него есть путь к регистрации
function AccountActions({ isCompact }: { isCompact: boolean }) {
  const { user, isPending } = useMe();
  const path = useCurrentPath();
  const [params] = useSearchParams();

  // Пока сессия проверяется, место занято: иначе вошедшему мелькнут кнопки входа
  if (isPending) return <div className="h-11 w-11" />;
  if (user) return <ProfileMenu user={user} />;

  // Со страниц входа возвращаем туда же, куда вёл исходный ?next=
  const next = path.startsWith('/sign-') ? safeNext(params.get('next')) : path;
  return (
    <>
      <Link to={signInUrl(next)} className={buttonStyles.ghost}>
        Sign in
      </Link>
      <Link
        to={signUpUrl(next)}
        className={`${buttonStyles.secondary} ${isCompact ? 'max-sm:hidden' : ''}`}
      >
        Sign up
      </Link>
    </>
  );
}

function SearchForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { q: query = '', category, sort, period } = parseFilters(params);

  function search(form: FormData) {
    const q = String(form.get('q')).trim();
    void navigate(feedUrl({ category, sort, period, q: q.length >= 2 ? q : undefined }));
  }

  return (
    <search className="max-md:order-last max-md:w-full md:max-w-md md:flex-1">
      <form
        key={query}
        onSubmit={(event) => {
          event.preventDefault();
          search(new FormData(event.currentTarget));
        }}
        className="focus-within:outline-ink flex h-11 items-center rounded-full bg-white pr-1 pl-5 focus-within:outline-3"
      >
        <input
          name="q"
          type="search"
          defaultValue={query}
          minLength={2}
          maxLength={100}
          placeholder="Search by title"
          aria-label="Search memes by title"
          className="placeholder:text-muted min-w-0 flex-1 bg-transparent outline-none"
        />
        <button
          type="submit"
          aria-label="Search"
          className="hover:bg-mist grid size-9 place-items-center rounded-full"
        >
          <SearchIcon />
        </button>
      </form>
    </search>
  );
}

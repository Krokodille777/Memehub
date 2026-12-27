import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useMe } from '../hooks/use-auth';
import { safeNext, signInUrl, signUpUrl } from '../lib/navigation';
import { Cat } from './Cat';

interface AuthLayoutProps {
  title: string;
  other: { text: string; label: string; page: 'sign-in' | 'sign-up' };
  children: ReactNode;
}

export function AuthLayout({ title, other, children }: AuthLayoutProps) {
  const { user } = useMe();
  const [params] = useSearchParams();
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const next = safeNext(params.get('next'));

  // Срабатывает и для уже вошедших, и сразу после успешного входа
  if (user) return <Navigate to={next} replace />;

  return (
    <section className="mx-auto w-full max-w-md px-4 pb-16">
      <title>{`${title} | Memehub`}</title>
      <Cat className="mx-auto -mb-10 block w-52" eyesClosed={isPasswordFocused} />
      <div
        className="border-ink relative rounded-xl border-3 bg-white p-6 sm:p-8"
        // Кот закрывает глаза, пока вводят пароль
        onFocus={(event) =>
          setIsPasswordFocused(
            event.target instanceof HTMLInputElement && event.target.type === 'password',
          )
        }
        onBlur={() => setIsPasswordFocused(false)}
      >
        <h1 className="font-display mb-5 text-5xl leading-none font-black">{title}</h1>
        {children}
        <p className="mt-6">
          {other.text}{' '}
          <Link
            to={other.page === 'sign-in' ? signInUrl(next) : signUpUrl(next)}
            className="text-chroma-deep font-semibold underline underline-offset-3"
          >
            {other.label}
          </Link>
        </p>
      </div>
    </section>
  );
}

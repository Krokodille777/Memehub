import { useEffect, useRef } from 'react';
import { errorMessage } from '../lib/errors';
import { buttonStyles } from './button-styles';

interface LoadMoreProps {
  onLoad: () => void;
  isLoading: boolean;
  error: Error | null;
}

// Подгружает следующую страницу при прокрутке. После ошибки ждёт клика, чтобы не слать запросы по кругу
export function LoadMore({ onLoad, isLoading, error }: LoadMoreProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isWaiting = !isLoading && !error;

  useEffect(() => {
    if (!isWaiting || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) onLoad();
      },
      { rootMargin: '600px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [isWaiting, onLoad]);

  return (
    <div ref={ref} className="mt-8 flex flex-col items-center gap-3">
      {error && <p role="alert">{errorMessage(error)}</p>}
      <button
        type="button"
        onClick={onLoad}
        disabled={isLoading}
        className={buttonStyles.secondary}
      >
        {isLoading ? 'Loading…' : error ? 'Try again' : 'Load more memes'}
      </button>
    </div>
  );
}

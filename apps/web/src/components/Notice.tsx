import type { ReactNode } from 'react';
import { Cat } from './Cat';

interface NoticeProps {
  title: string;
  text: string;
  children?: ReactNode;
}

// Пустые состояния и ошибки: что случилось и что можно сделать
export function Notice({ title, text, children }: NoticeProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-12 text-center">
      <Cat className="w-40" />
      <h2 className="font-display mt-4 text-4xl leading-none font-black">{title}</h2>
      <p className="text-muted mt-2">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

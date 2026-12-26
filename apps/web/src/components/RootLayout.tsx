import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Header } from './Header';
import { Toaster } from './Toaster';

const GREEN_PAGES = new Set(['/', '/sign-in', '/sign-up']);

export function RootLayout() {
  const { pathname } = useLocation();
  const isGreen = GREEN_PAGES.has(pathname);

  return (
    <div className={`flex min-h-dvh flex-col ${isGreen ? 'bg-chroma' : 'bg-mist'}`}>
      <Header showSearch={!isGreen} />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}

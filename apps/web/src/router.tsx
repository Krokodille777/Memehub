import { createBrowserRouter } from 'react-router';
import { RequireAuth } from './components/RequireAuth';
import { RootLayout } from './components/RootLayout';
import { CrashPage } from './pages/CrashPage';
import { FeedPage } from './pages/FeedPage';
import { HomePage } from './pages/HomePage';
import { MemePage } from './pages/MemePage';
import { NotFoundPage } from './pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <CrashPage />,
    HydrateFallback: () => null,
    children: [
      { path: '/', element: <HomePage /> },
      // Страницы с формами загружаются отдельно: большинству посетителей они не нужны
      {
        path: '/sign-in',
        lazy: async () => ({ Component: (await import('./pages/SignInPage')).SignInPage }),
      },
      {
        path: '/sign-up',
        lazy: async () => ({ Component: (await import('./pages/SignUpPage')).SignUpPage }),
      },
      { path: '/memes', element: <FeedPage /> },
      { path: '/memes/:id', element: <MemePage /> },
      {
        path: '/create',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('./pages/CreatePage')).CreatePage }),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

import { Navigate, Outlet } from 'react-router';
import { useMe } from '../hooks/use-auth';
import { signInUrl, useCurrentPath } from '../lib/navigation';

export function RequireAuth() {
  const { user, isPending } = useMe();
  const path = useCurrentPath();

  if (isPending) return null;
  return user ? <Outlet /> : <Navigate to={signInUrl(path)} replace />;
}

import { ApiError } from '../api/client';

function formatWait(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  return `${Math.ceil(seconds / 60)} min`;
}

export function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Something broke on this page. Reload and try again.';
  if (error.status === 429) {
    return `You're going too fast. Try again in ${formatWait(error.retryAfter ?? 60)}.`;
  }
  if (error.code === 'INTERNAL_SERVER_ERROR') {
    return 'The server failed to handle this. Try again in a minute.';
  }
  return error.message;
}

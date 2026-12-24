import type { PublicUser } from '../services/auth.service.js';
import { ForbiddenError } from './errors.js';

export function assertOwnerOrModerator(user: PublicUser, ownerId: number) {
  const isOwner = user.id === ownerId;
  const isModerator = user.role === 'MODERATOR' || user.role === 'ADMIN';

  if (!isOwner && !isModerator) {
    throw new ForbiddenError('Insufficient permissions');
  }
}

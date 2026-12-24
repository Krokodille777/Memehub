import { idSchema } from '@memehub/shared';
import { Router } from 'express';
import { requireAuth } from '../middlewares/require-auth.js';
import { deleteComment } from '../services/comment.service.js';

export const commentsRouter = Router();

commentsRouter.delete('/:id', requireAuth, async (req, res) => {
  const id = idSchema.parse(req.params.id);
  await deleteComment(id, req.user!);
  res.status(204).end();
});

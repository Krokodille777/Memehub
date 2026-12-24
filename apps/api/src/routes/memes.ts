import {
  commentSchema,
  createMemeSchema,
  feedQuerySchema,
  idSchema,
  paginationSchema,
  reportSchema,
  voteSchema,
} from '@memehub/shared';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { BadRequestError } from '../lib/errors.js';
import { commentLimit, memePostLimit, reportLimit, voteLimit } from '../middlewares/rate-limit.js';
import { optionalAuth, requireAuth } from '../middlewares/require-auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { createComment, listComments } from '../services/comment.service.js';
import { createMeme, getMeme, listMemes, removeMeme } from '../services/meme.service.js';
import { createReport } from '../services/report.service.js';
import { setVote } from '../services/vote.service.js';

export const memesRouter = Router();

memesRouter.get('/', optionalAuth, listMemesHandler);
// Лимит стоит до uploadImage, чтобы не принимать файлы от спамера
memesRouter.post('/', requireAuth, memePostLimit.middleware, uploadImage, createMemeHandler);
memesRouter.get('/:id', optionalAuth, getMemeHandler);
memesRouter.delete('/:id', requireAuth, deleteMemeHandler);

memesRouter.put('/:id/vote', requireAuth, voteLimit.middleware, voteHandler);
memesRouter.get('/:id/comments', listCommentsHandler);
memesRouter.post('/:id/comments', requireAuth, commentLimit.middleware, createCommentHandler);
memesRouter.post('/:id/report', requireAuth, reportLimit.middleware, reportHandler);

async function listMemesHandler(req: Request, res: Response) {
  const query = feedQuerySchema.parse(req.query);
  res.json(await listMemes(query, req.user?.id));
}

async function createMemeHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new BadRequestError('Image is required');
  }
  const input = createMemeSchema.parse(req.body);
  const meme = await createMeme(req.user!.id, input, req.file.buffer);
  res.status(201).json(meme);
}

async function getMemeHandler(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  res.json(await getMeme(id, req.user?.id));
}

async function deleteMemeHandler(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  await removeMeme(id, req.user!);
  res.status(204).end();
}

async function voteHandler(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  const { value } = voteSchema.parse(req.body);
  res.json(await setVote(id, req.user!.id, value));
}

async function listCommentsHandler(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  const query = paginationSchema.parse(req.query);
  res.json(await listComments(id, query));
}

async function createCommentHandler(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  const { content } = commentSchema.parse(req.body);
  res.status(201).json(await createComment(id, req.user!.id, content));
}

async function reportHandler(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  const { reason } = reportSchema.parse(req.body);
  res.status(201).json(await createReport(id, req.user!.id, reason));
}

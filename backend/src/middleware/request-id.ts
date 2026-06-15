import type { RequestHandler } from 'express';
import { nanoid } from 'nanoid';

declare module 'express-serve-static-core' {
  interface Request { id: string }
}

export const requestId: RequestHandler = (req, res, next) => {
  const id = (req.headers['x-request-id'] as string) || nanoid(12);
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};

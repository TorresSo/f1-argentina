import type { RequestHandler } from 'express';
import { z } from 'zod';
import { registerToken } from '../services/notifications.service';

const registerSchema = z.object({
  token: z.string().min(10),
  userId: z.string().optional(),
});

export const register: RequestHandler = async (req, res, next) => {
  try {
    const { token, userId } = registerSchema.parse(req.body);
    await registerToken(token, userId);
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
};

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { pool } from '../config/database';
import { env } from '../config/env';

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = '90d';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

interface AuthResult {
  user: AuthUser;
  token: string;
}

function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): { sub: string } {
  return jwt.verify(token, env.JWT_SECRET) as { sub: string };
}

export async function register(email: string, password: string, name: string): Promise<AuthResult> {
  const trimmedName = name.trim().slice(0, 24);
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedName) throw httpError(400, 'El nombre no puede estar vacío');
  if (!trimmedEmail || !trimmedEmail.includes('@')) throw httpError(400, 'Email inválido');
  if (password.length < 6) throw httpError(400, 'La contraseña debe tener al menos 6 caracteres');

  const { rows: existing } = await pool.query(
    'SELECT id FROM tournament_users WHERE email = $1',
    [trimmedEmail],
  );
  if (existing.length > 0) throw httpError(409, 'Ya existe una cuenta con ese email');

  const id = randomUUID();
  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  const { rows } = await pool.query<{ id: string; email: string; name: string; created_at: string }>(
    `INSERT INTO tournament_users (id, email, password_hash, name)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, name, created_at`,
    [id, trimmedEmail, hash, trimmedName],
  );

  const user: AuthUser = {
    id: rows[0].id,
    email: rows[0].email,
    name: rows[0].name,
    createdAt: rows[0].created_at,
  };

  return { user, token: signToken(user.id) };
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const trimmedEmail = email.trim().toLowerCase();

  const { rows } = await pool.query<{
    id: string;
    email: string;
    password_hash: string;
    name: string;
    created_at: string;
  }>(
    'SELECT id, email, password_hash, name, created_at FROM tournament_users WHERE email = $1',
    [trimmedEmail],
  );

  if (rows.length === 0) throw httpError(401, 'Email o contraseña incorrectos');

  const valid = await bcrypt.compare(password, rows[0].password_hash);
  if (!valid) throw httpError(401, 'Email o contraseña incorrectos');

  const user: AuthUser = {
    id: rows[0].id,
    email: rows[0].email,
    name: rows[0].name,
    createdAt: rows[0].created_at,
  };

  return { user, token: signToken(user.id) };
}

function httpError(status: number, message: string): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}

import { api } from './client';

export async function registerPushToken(token: string, userId?: string) {
  await api.post('/push/register', { token, userId });
}

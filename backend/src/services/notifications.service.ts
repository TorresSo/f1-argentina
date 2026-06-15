import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { pool } from '../config/database';

const expo = new Expo({ accessToken: env.EXPO_ACCESS_TOKEN, useFcmV1: true });

export async function registerToken(token: string, userId?: string) {
  if (!Expo.isExpoPushToken(token)) {
    throw new Error('Token Expo inválido');
  }
  await pool.query(
    `INSERT INTO push_tokens (token, user_id, created_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id`,
    [token, userId ?? null],
  );
}

export async function broadcast(title: string, body: string, data: Record<string, unknown> = {}) {
  const { rows } = await pool.query<{ token: string }>(`SELECT token FROM push_tokens`);
  const messages: ExpoPushMessage[] = rows
    .filter((r) => Expo.isExpoPushToken(r.token))
    .map((r) => ({
      to: r.token,
      sound: 'default',
      title,
      body,
      data,
      priority: 'high',
      channelId: 'f1-events',
    }));

  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      logger.info({ count: tickets.length }, 'push enviado');
    } catch (err) {
      logger.error({ err }, 'fallo enviando push');
    }
  }
}

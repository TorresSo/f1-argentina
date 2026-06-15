import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 60, checkperiod: 30, useClones: false });

export async function cached<T>(key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<T> {
  const hit = cache.get<T>(key);
  if (hit !== undefined) return hit;

  const value = await loader();
  cache.set(key, value, ttlSeconds);
  return value;
}

export function invalidate(prefix: string) {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.del(key);
  }
}

export function cacheStats() {
  return cache.getStats();
}

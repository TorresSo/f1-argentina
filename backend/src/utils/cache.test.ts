import { cached, invalidate } from './cache';

describe('cache', () => {
  it('llama al loader una sola vez para la misma key', async () => {
    let calls = 0;
    const loader = async () => {
      calls += 1;
      return { val: 42 };
    };
    const a = await cached('test:1', 60, loader);
    const b = await cached('test:1', 60, loader);
    expect(a).toEqual({ val: 42 });
    expect(b).toEqual({ val: 42 });
    expect(calls).toBe(1);
  });

  it('invalidate por prefijo limpia solo lo que matchea', async () => {
    await cached('users:1', 60, async () => 'a');
    await cached('users:2', 60, async () => 'b');
    await cached('teams:1', 60, async () => 'c');

    invalidate('users:');

    let recomputed = 0;
    await cached('users:1', 60, async () => {
      recomputed += 1;
      return 'a';
    });
    await cached('teams:1', 60, async () => {
      recomputed += 1;
      return 'c';
    });
    expect(recomputed).toBe(1); // solo users:1 se recomputó
  });
});

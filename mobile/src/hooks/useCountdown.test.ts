import { renderHook, act } from '@testing-library/react-native';
import { useCountdown } from './useCountdown';

describe('useCountdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('devuelve null cuando no hay target', () => {
    const { result } = renderHook(() => useCountdown(undefined));
    expect(result.current).toBeNull();
  });

  it('descompone el tiempo restante en días/horas/min/seg', () => {
    const now = new Date('2026-06-01T12:00:00Z').getTime();
    jest.setSystemTime(now);
    const target = new Date(now + 3 * 86_400_000 + 2 * 3_600_000 + 30 * 60_000 + 15_000).toISOString();
    const { result } = renderHook(() => useCountdown(target));
    expect(result.current).toEqual(
      expect.objectContaining({ days: 3, hours: 2, minutes: 30, seconds: 15, isPast: false }),
    );
  });

  it('marca isPast cuando el target ya pasó', () => {
    const past = new Date(Date.now() - 1000).toISOString();
    const { result } = renderHook(() => useCountdown(past));
    expect(result.current?.isPast).toBe(true);
  });

  it('actualiza cada segundo', () => {
    const now = Date.now();
    jest.setSystemTime(now);
    const target = new Date(now + 10_000).toISOString();
    const { result } = renderHook(() => useCountdown(target));
    const initialSeconds = result.current!.seconds;

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current!.seconds).toBe(initialSeconds - 2);
  });
});

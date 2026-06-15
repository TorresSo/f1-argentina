import { useQuery } from '@tanstack/react-query';
import { fetchSchedule } from '@/api/schedule';

export function useSchedule(season?: number) {
  return useQuery({
    queryKey: ['schedule', season ?? 'current'],
    queryFn: () => fetchSchedule(season),
    staleTime: 1000 * 60 * 30,
  });
}

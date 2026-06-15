import { useQuery } from '@tanstack/react-query';
import { fetchNextRace } from '@/api/schedule';

export function useNextRace() {
  return useQuery({
    queryKey: ['race', 'next'],
    queryFn: fetchNextRace,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
    refetchInterval: 1000 * 60 * 5,
  });
}

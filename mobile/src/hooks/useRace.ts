import { useQuery } from '@tanstack/react-query';
import { fetchRace, fetchResults } from '@/api/schedule';

export function useRace(round: number | null) {
  return useQuery({
    queryKey: ['race', round],
    queryFn: () => fetchRace(round!),
    enabled: round !== null && !Number.isNaN(round),
    staleTime: 1000 * 60 * 5,
  });
}

export function useRaceResults(round: number | null, session: 'race' | 'qualifying' = 'race') {
  return useQuery({
    queryKey: ['race', round, 'results', session],
    queryFn: () => fetchResults(round!, session),
    enabled: round !== null && !Number.isNaN(round),
    staleTime: 1000 * 60,
  });
}

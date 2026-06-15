import { useQuery } from '@tanstack/react-query';
import {
  fetchConstructorStandings,
  fetchDriverStandings,
} from '@/api/standings';

export function useDriverStandings() {
  return useQuery({
    queryKey: ['standings', 'drivers'],
    queryFn: fetchDriverStandings,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });
}

export function useConstructorStandings() {
  return useQuery({
    queryKey: ['standings', 'constructors'],
    queryFn: fetchConstructorStandings,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });
}

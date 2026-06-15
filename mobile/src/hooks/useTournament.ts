import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchLeaderboard,
  fetchNextPrediction,
  fetchProfile,
  savePrediction,
} from '@/api/tournament';
import { useUserStore } from '@/store/user.store';

export function useNextPrediction() {
  const user = useUserStore((s) => s.user);
  return useQuery({
    queryKey: ['tournament', 'next-prediction'],
    queryFn: fetchNextPrediction,
    enabled: !!user?.token,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
  });
}

export function useSavePrediction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ round, top10 }: { round: number; top10: string[] }) =>
      savePrediction(round, top10),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tournament', 'next-prediction'] });
      qc.invalidateQueries({ queryKey: ['tournament', 'profile'] });
    },
  });
}

export function useLeaderboard(scope: 'global' | 'weekly' | 'annual' = 'global') {
  return useQuery({
    queryKey: ['tournament', 'leaderboard', scope],
    queryFn: () => fetchLeaderboard(scope),
    staleTime: 1000 * 60,
    refetchOnWindowFocus: true,
  });
}

export function useProfile() {
  const user = useUserStore((s) => s.user);
  return useQuery({
    queryKey: ['tournament', 'profile'],
    queryFn: fetchProfile,
    enabled: !!user?.token,
    staleTime: 1000 * 60,
  });
}

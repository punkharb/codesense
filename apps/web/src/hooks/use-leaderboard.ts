import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useLeaderboard(params: { lang?: string; window?: '7d' | '30d' | 'all' }) {
  return useQuery({
    queryKey: ['leaderboard', params.lang ?? 'all', params.window ?? '30d'],
    queryFn: () => api.getLeaderboard(params),
    staleTime: 30_000,
  });
}

export function useEloLeaderboard() {
  return useQuery({
    queryKey: ['leaderboard', 'elo'],
    queryFn: () => api.getEloLeaderboard(),
    staleTime: 30_000,
  });
}

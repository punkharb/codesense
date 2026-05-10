import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useDailyToday() {
  return useQuery({
    queryKey: ['daily', 'today'],
    queryFn: () => api.getDailyToday(),
    staleTime: 5 * 60_000,
  });
}

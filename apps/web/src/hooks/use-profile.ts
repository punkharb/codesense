import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useProfile(slug: string) {
  return useQuery({
    queryKey: ['profile', slug],
    queryFn: () => api.getProfile(slug),
    enabled: Boolean(slug),
  });
}

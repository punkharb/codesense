import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useBillingUsage() {
  return useQuery({
    queryKey: ['billing', 'usage'],
    queryFn: () => api.getBillingUsage(),
    staleTime: 30_000,
  });
}

export function useStartCheckout() {
  return useMutation({
    mutationFn: (interval: 'monthly' | 'yearly') => api.startCheckout(interval),
    onSuccess: (data) => {
      if (data.url && typeof window !== 'undefined') window.location.href = data.url;
    },
  });
}

export function useOpenPortal() {
  return useMutation({
    mutationFn: () => api.openBillingPortal(),
    onSuccess: (data) => {
      if (data.url && typeof window !== 'undefined') window.location.href = data.url;
    },
  });
}

export function useShareSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; shareOptIn: boolean }) =>
      api.shareSubmission(input.id, input.shareOptIn),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gallery'] });
    },
  });
}

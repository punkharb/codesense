import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { onAuthChange, setAuthToken } from '@/lib/session';

export function useMe() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['me'],
    queryFn: () => api.getMe(),
    staleTime: 5 * 60_000,
  });

  // re-fetch when auth token changes
  const [, force] = useState(0);
  useEffect(() => {
    return onAuthChange(() => {
      force((n) => n + 1);
      qc.invalidateQueries({ queryKey: ['me'] });
    });
  }, [qc]);

  return query;
}

export function useRequestAuthLink() {
  return useMutation({
    mutationFn: (email: string) => api.requestAuthLink(email),
  });
}

export function useVerifyAuthToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { token: string; displayName?: string }) =>
      api.verifyAuthToken(input.token, { displayName: input.displayName }),
    onSuccess: (data) => {
      setAuthToken(data.token);
      qc.setQueryData(['me'], { user: data.user });
      qc.invalidateQueries({ queryKey: ['history'] });
    },
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.signOut(),
    onSuccess: () => {
      setAuthToken(null);
      qc.setQueryData(['me'], { user: null });
      qc.invalidateQueries({ queryKey: ['history'] });
    },
  });
}

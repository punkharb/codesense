import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BattleSubmitRequest } from '@codesense/shared';
import { api } from '../lib/api';
import type { CreateBattleBody } from '../lib/api';

export function useCreateBattle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateBattleBody) => api.createBattle(body),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['battle', data.battle.id] });
    },
  });
}

export function useJoinBattle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.joinBattle(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['battle', id] });
    },
  });
}

export function useBattle(id: string, pollMs: number | false = 5000) {
  return useQuery({
    queryKey: ['battle', id],
    queryFn: () => api.getBattle(id),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      if (!pollMs) return false;
      const status = query.state.data?.battle?.status;
      if (status === 'complete' || status === 'expired') return false;
      return pollMs;
    },
  });
}

export function useSubmitBattle(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BattleSubmitRequest) => api.submitBattle(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['battle', id] });
    },
  });
}

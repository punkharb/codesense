import { useMutation, useQuery } from '@tanstack/react-query';
import type { Language, ProblemSource } from '@codesense/shared';
import { api } from '../lib/api';
import type { GenerateProblemBody } from '../lib/api';

export function useCurated() {
  return useQuery({
    queryKey: ['curated'],
    queryFn: () => api.listCurated(),
    staleTime: 5 * 60_000,
  });
}

export function useCuratedProblem(id: string) {
  return useQuery({
    queryKey: ['curated', id],
    queryFn: () => api.getCurated(id),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

export function useGeneratedProblem(id: string) {
  return useQuery({
    queryKey: ['generated', id],
    queryFn: () => api.getGenerated(id),
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
}

export function useGenerateProblem() {
  return useMutation({
    mutationFn: (body: GenerateProblemBody) => api.generateProblem(body),
  });
}

export function useTranslateStarter() {
  return useMutation({
    mutationFn: (body: {
      problemId: string;
      problemSource: ProblemSource;
      targetLanguage: Language;
    }) => api.translateStarter(body),
  });
}

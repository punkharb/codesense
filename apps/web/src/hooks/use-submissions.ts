import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Submission, SubmitRequest } from '@codesense/shared';
import { api } from '../lib/api';
import { trackEvent } from '@/lib/analytics';

const FIRST_SUBMIT_KEY = 'codesense.firstSubmitDone';

export function useSubmit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitRequest) => api.submit(body),
    onSuccess: (data: Submission) => {
      qc.setQueryData(['submission', data.id], data);
      qc.invalidateQueries({ queryKey: ['history'] });
      const isFirst = typeof window !== 'undefined' && !localStorage.getItem(FIRST_SUBMIT_KEY);
      if (isFirst) {
        localStorage.setItem(FIRST_SUBMIT_KEY, '1');
        trackEvent('submitted_first', {
          score: data.qualityScore,
          problemId: data.problemId,
          source: data.problemSource,
        });
      }
      trackEvent('submitted', {
        score: data.qualityScore,
        passed: data.serverResults.passed,
        failed: data.serverResults.failed,
      });
    },
  });
}

export function useSubmission(id: string) {
  return useQuery({
    queryKey: ['submission', id],
    queryFn: () => api.getSubmission(id),
    enabled: Boolean(id),
  });
}

export function useHistory() {
  return useQuery({
    queryKey: ['history'],
    queryFn: () => api.listHistory(),
  });
}

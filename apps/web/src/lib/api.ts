import { QueryClient } from '@tanstack/react-query';
import type {
  ApiError,
  Battle,
  BattleResult,
  BattleSubmitRequest,
  ClientProblem,
  ProblemSummary,
  Submission,
  SubmissionListItem,
  SubmitRequest,
  Difficulty,
  Language,
} from '@codesense/shared';
import { getAuthToken, getDisplayName, getSessionId } from './session';

export const API_BASE = '/api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export class ApiRequestError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('x-session-id', getSessionId());
  const name = getDisplayName();
  if (name) headers.set('x-display-name', name);
  const token = getAuthToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as Partial<ApiError>;
    throw new ApiRequestError(
      res.status,
      body.error ?? `HTTP ${res.status}`,
      body.code,
      body.details,
    );
  }
  return (await res.json()) as T;
}

export interface GenerateProblemBody {
  difficulty: Difficulty;
  theme?: string | null;
  language?: Language;
}

export interface CreateBattleBody {
  difficulty: Difficulty;
  theme?: string | null;
  language?: Language;
  perPlayerBudgetMs?: number;
}

export interface AuthedUser {
  id: string;
  email: string;
  displayName: string | null;
  slug: string;
  plan: 'free' | 'pro';
  eloRating: number;
  peakElo: number;
  emailDigestOptIn: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface DailyToday {
  date: string;
  problemId: string;
  problemSource: 'curated';
  language: Language;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface ProfileResponse {
  user: {
    slug: string;
    displayName: string;
    plan: 'free' | 'pro';
    eloRating: number;
    peakElo: number;
    createdAt: string;
  };
  stats: {
    totalSubmissions: number;
    avgScore: number;
    streak: {
      current: number;
      best: number;
      totalSolveDays: number;
      lastSolveDate: string | null;
    };
  };
  achievements: { code: string; earnedAt: string }[];
  recent: {
    id: string;
    problemId: string;
    problemSource: 'curated' | 'generated';
    problemTitle: string;
    qualityScore: number;
    language: Language;
    createdAt: string;
    shared: boolean;
  }[];
}

export const api = {
  listCurated: () => request<ProblemSummary[]>('/problems/curated'),
  getCurated: (id: string) => request<ClientProblem>(`/problems/curated/${id}`),
  generateProblem: (body: GenerateProblemBody) =>
    request<ClientProblem>('/problems/generate', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getGenerated: (id: string) => request<ClientProblem>(`/problems/generated/${id}`),
  translateStarter: (body: {
    problemId: string;
    problemSource: 'curated' | 'generated';
    targetLanguage: Language;
  }) =>
    request<{ code: string }>('/problems/translate-starter', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  submit: (body: SubmitRequest) =>
    request<Submission>('/submissions', { method: 'POST', body: JSON.stringify(body) }),
  getSubmission: (id: string) => request<Submission>(`/submissions/${id}`),
  listHistory: () => request<SubmissionListItem[]>('/history'),
  createBattle: (body: CreateBattleBody) =>
    request<{ battle: Battle; problem: ClientProblem }>('/battles', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  joinBattle: (id: string) =>
    request<Battle>(`/battles/${id}/join`, { method: 'POST', body: '{}' }),
  submitBattle: (id: string, body: BattleSubmitRequest) =>
    request<Battle>(`/battles/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getBattle: (id: string) => request<BattleResult>(`/battles/${id}`),

  // auth
  requestAuthLink: (email: string) =>
    request<{ ok: true }>('/auth/request-link', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  verifyAuthToken: (token: string, opts?: { displayName?: string }) =>
    request<{
      token: string;
      sessionId: string;
      user: AuthedUser;
      claimed: { submissions: number; battles: number; generatedProblems: number };
    }>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({
        token,
        anonymousSessionId: getSessionId(),
        displayName: opts?.displayName,
      }),
    }),
  signOut: () => request<{ ok: true }>('/auth/sign-out', { method: 'POST' }),
  getMe: () => request<{ user: AuthedUser | null }>('/auth/me'),

  // daily + profiles
  getDailyToday: () => request<DailyToday>('/daily/today'),
  getProfile: (slug: string) => request<ProfileResponse>(`/u/${slug}`),

  // leaderboard
  getLeaderboard: (params?: { lang?: string; window?: '7d' | '30d' | 'all' }) => {
    const qs = new URLSearchParams();
    if (params?.lang) qs.set('lang', params.lang);
    if (params?.window) qs.set('window', params.window);
    return request<LeaderboardResponse>(`/leaderboard${qs.size ? `?${qs}` : ''}`);
  },
  getEloLeaderboard: () => request<EloLeaderboardResponse>('/leaderboard/elo'),

  // gallery
  getGallery: (problemId: string) => request<GalleryResponse>(`/gallery/${problemId}`),
  shareSubmission: (id: string, shareOptIn: boolean) =>
    request<{ ok: true; shareOptIn: boolean }>(`/gallery/submission/${id}/share`, {
      method: 'POST',
      body: JSON.stringify({ shareOptIn }),
    }),

  // referrals
  trackReferral: (inviterSlug: string) =>
    request<{ ok: true; skipped?: string }>('/referrals/track', {
      method: 'POST',
      body: JSON.stringify({ inviterSlug }),
    }),

  // billing
  startCheckout: (interval: 'monthly' | 'yearly') =>
    request<{ url: string | null }>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ interval }),
    }),
  openBillingPortal: () => request<{ url: string }>('/billing/portal', { method: 'POST' }),
  getBillingUsage: () => request<BillingUsageResponse>('/billing/usage'),
};

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  slug: string;
  displayName: string;
  plan: 'free' | 'pro';
  eloRating: number;
  totalQuality: number;
  submissions: number;
  avgScore: number;
}

export interface LeaderboardResponse {
  window: string;
  language: string | null;
  entries: LeaderboardEntry[];
}

export interface EloLeaderboardResponse {
  entries: {
    rank: number;
    userId: string;
    slug: string;
    displayName: string;
    plan: 'free' | 'pro';
    eloRating: number;
    peakElo: number;
  }[];
}

export interface GalleryEntry {
  id: string;
  qualityScore: number;
  language: Language;
  code: string;
  feedback: string;
  createdAt: string;
  author: { id: string; slug: string; displayName: string | null } | null;
}

export interface GalleryResponse {
  problemId: string;
  entries: GalleryEntry[];
}

export interface QuotaProbe {
  used: number;
  limit: number;
  resetAt: string;
}

export interface BillingUsageResponse {
  plan: 'free' | 'pro';
  subscriptionStatus: string | null;
  currentPeriodEnd: string | null;
  trialEndsAt: string | null;
  usage: {
    generate: QuotaProbe;
    submission: QuotaProbe;
    battleCreate: QuotaProbe;
    plan: 'free' | 'pro';
  };
}

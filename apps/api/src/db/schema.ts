import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    displayName: text('display_name'),
    slug: text('slug').notNull(),
    plan: text('plan').notNull().default('free'),
    eloRating: integer('elo_rating').notNull().default(1200),
    peakElo: integer('peak_elo').notNull().default(1200),
    emailVerifiedAt: text('email_verified_at'),
    emailDigestOptIn: integer('email_digest_opt_in', { mode: 'boolean' }).notNull().default(false),
    stripeCustomerId: text('stripe_customer_id'),
    stripeSubscriptionId: text('stripe_subscription_id'),
    subscriptionStatus: text('subscription_status'),
    currentPeriodEnd: text('current_period_end'),
    trialEndsAt: text('trial_ends_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    emailIdx: index('users_email_idx').on(t.email),
    slugIdx: index('users_slug_idx').on(t.slug),
  }),
);

export const magicLinkTokens = sqliteTable(
  'magic_link_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: text('expires_at').notNull(),
    usedAt: text('used_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    tokenIdx: index('magic_link_token_idx').on(t.tokenHash),
    userIdx: index('magic_link_user_idx').on(t.userId),
  }),
);

export const authSessions = sqliteTable(
  'auth_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    userAgent: text('user_agent'),
    ipHash: text('ip_hash'),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    revokedAt: text('revoked_at'),
  },
  (t) => ({
    userIdx: index('auth_sessions_user_idx').on(t.userId),
  }),
);

export const dailyProblems = sqliteTable('daily_problems', {
  date: text('date').primaryKey(),
  problemId: text('problem_id').notNull(),
  problemSource: text('problem_source').notNull(),
  language: text('language').notNull(),
  createdAt: text('created_at').notNull(),
});

export const achievements = sqliteTable(
  'achievements',
  {
    userId: text('user_id').notNull(),
    code: text('code').notNull(),
    earnedAt: text('earned_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.code] }),
    userIdx: index('achievements_user_idx').on(t.userId),
  }),
);

export const generatedProblems = sqliteTable(
  'generated_problems',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    userId: text('user_id'),
    difficulty: text('difficulty').notNull(),
    theme: text('theme'),
    language: text('language').notNull(),
    title: text('title').notNull(),
    functionName: text('function_name').notNull(),
    description: text('description').notNull(),
    examples: text('examples', { mode: 'json' }).notNull(),
    starterCode: text('starter_code').notNull(),
    testCases: text('test_cases', { mode: 'json' }).notNull(),
    rubric: text('rubric', { mode: 'json' }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    sessionIdx: index('gp_session_idx').on(t.sessionId),
    userIdx: index('gp_user_idx').on(t.userId),
  }),
);

export const submissions = sqliteTable(
  'submissions',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    userId: text('user_id'),
    problemId: text('problem_id').notNull(),
    problemSource: text('problem_source').notNull(),
    problemTitle: text('problem_title').notNull(),
    code: text('code').notNull(),
    language: text('language').notNull(),
    serverResults: text('server_results', { mode: 'json' }).notNull(),
    qualityScore: integer('quality_score').notNull(),
    qualityBreakdown: text('quality_breakdown', { mode: 'json' }).notNull(),
    rubricMatches: text('rubric_matches', { mode: 'json' }).notNull(),
    feedback: text('feedback').notNull(),
    suggestions: text('suggestions', { mode: 'json' }).notNull(),
    durationMs: integer('duration_ms').notNull(),
    shareOptIn: integer('share_opt_in', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    sessionIdx: index('sub_session_idx').on(t.sessionId),
    userIdx: index('sub_user_idx').on(t.userId),
    userCreatedIdx: index('sub_user_created_idx').on(t.userId, t.createdAt),
  }),
);

export const battles = sqliteTable(
  'battles',
  {
    id: text('id').primaryKey(),
    status: text('status').notNull(),
    problemId: text('problem_id').notNull(),
    problemSource: text('problem_source').notNull(),
    language: text('language').notNull(),
    difficulty: text('difficulty').notNull(),
    perPlayerBudgetMs: integer('per_player_budget_ms').notNull(),
    hostSessionId: text('host_session_id').notNull(),
    hostUserId: text('host_user_id'),
    hostDisplayName: text('host_display_name'),
    hostJoinedAt: text('host_joined_at').notNull(),
    hostStartedAt: text('host_started_at'),
    hostSubmittedAt: text('host_submitted_at'),
    hostSubmissionId: text('host_submission_id'),
    opponentSessionId: text('opponent_session_id'),
    opponentUserId: text('opponent_user_id'),
    opponentDisplayName: text('opponent_display_name'),
    opponentJoinedAt: text('opponent_joined_at'),
    opponentStartedAt: text('opponent_started_at'),
    opponentSubmittedAt: text('opponent_submitted_at'),
    opponentSubmissionId: text('opponent_submission_id'),
    winnerSessionId: text('winner_session_id'),
    hostScore: integer('host_score'),
    opponentScore: integer('opponent_score'),
    hostEloDelta: integer('host_elo_delta'),
    opponentEloDelta: integer('opponent_elo_delta'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    hostIdx: index('battle_host_idx').on(t.hostSessionId),
    opponentIdx: index('battle_opponent_idx').on(t.opponentSessionId),
    statusIdx: index('battle_status_idx').on(t.status),
    hostUserIdx: index('battle_host_user_idx').on(t.hostUserId),
    opponentUserIdx: index('battle_opp_user_idx').on(t.opponentUserId),
  }),
);

export const aiUsageLog = sqliteTable(
  'ai_usage_log',
  {
    id: text('id').primaryKey(),
    userId: text('user_id'),
    sessionId: text('session_id'),
    action: text('action').notNull(),
    provider: text('provider').notNull(),
    model: text('model'),
    promptTokens: integer('prompt_tokens'),
    completionTokens: integer('completion_tokens'),
    costUsd: text('cost_usd'),
    latencyMs: integer('latency_ms').notNull(),
    success: integer('success', { mode: 'boolean' }).notNull().default(true),
    requestId: text('request_id'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    userIdx: index('ai_usage_user_idx').on(t.userId, t.createdAt),
    sessionIdx: index('ai_usage_session_idx').on(t.sessionId, t.createdAt),
    actionIdx: index('ai_usage_action_idx').on(t.action, t.createdAt),
  }),
);

export const referrals = sqliteTable(
  'referrals',
  {
    id: text('id').primaryKey(),
    inviterUserId: text('inviter_user_id').notNull(),
    invitedUserId: text('invited_user_id').notNull(),
    status: text('status').notNull().default('pending'),
    createdAt: text('created_at').notNull(),
    completedAt: text('completed_at'),
  },
  (t) => ({
    inviterIdx: index('ref_inviter_idx').on(t.inviterUserId),
    invitedIdx: index('ref_invited_idx').on(t.invitedUserId),
  }),
);

export const stripeEvents = sqliteTable('stripe_events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  receivedAt: text('received_at').notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type UserInsert = typeof users.$inferInsert;
export type MagicLinkRow = typeof magicLinkTokens.$inferSelect;
export type MagicLinkInsert = typeof magicLinkTokens.$inferInsert;
export type AuthSessionRow = typeof authSessions.$inferSelect;
export type AuthSessionInsert = typeof authSessions.$inferInsert;
export type DailyProblemRow = typeof dailyProblems.$inferSelect;
export type DailyProblemInsert = typeof dailyProblems.$inferInsert;
export type AchievementRow = typeof achievements.$inferSelect;
export type AchievementInsert = typeof achievements.$inferInsert;
export type GeneratedProblemRow = typeof generatedProblems.$inferSelect;
export type GeneratedProblemInsert = typeof generatedProblems.$inferInsert;
export type SubmissionRow = typeof submissions.$inferSelect;
export type SubmissionInsert = typeof submissions.$inferInsert;
export type BattleRow = typeof battles.$inferSelect;
export type BattleInsert = typeof battles.$inferInsert;
export type AiUsageRow = typeof aiUsageLog.$inferSelect;
export type AiUsageInsert = typeof aiUsageLog.$inferInsert;
export type ReferralRow = typeof referrals.$inferSelect;
export type ReferralInsert = typeof referrals.$inferInsert;
export type StripeEventRow = typeof stripeEvents.$inferSelect;
export type StripeEventInsert = typeof stripeEvents.$inferInsert;

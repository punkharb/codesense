# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **`projectscope.md`** holds the full blueprint (stack, schema, API contracts, build phases). Read it before non-trivial work. This file is the lean entry point.

---

## Commands

```bash
pnpm install                                     # install all workspace deps
pnpm dev                                         # run web + api concurrently
pnpm --filter web dev                            # frontend only (port 5173)
pnpm --filter api dev                            # backend only (port 3000)
pnpm --filter api db:push                        # apply Drizzle schema to SQLite
pnpm --filter api db:studio                      # open Drizzle Studio
pnpm typecheck                                   # tsc --noEmit across workspace (must pass before merge)
pnpm lint                                        # eslint across workspace
pnpm build                                       # production build (web + api)
pnpm test                                        # full test suite (when added)
```

---

## Architecture (big picture)

**Monorepo via pnpm workspace.** Three packages:

- `apps/web/` — Vite + React 19 + TypeScript SPA. UI, routing, state.
- `apps/api/` — Hono + TypeScript backend. REST endpoints, DB access, AI layer.
- `packages/shared/` — Shared TypeScript types between web and api. Plain types only, zero runtime deps.

**Frontend stack:** Vite 6 + React 19 + Tailwind CSS v4 + shadcn/ui + TanStack Query for server state + TanStack Router for navigation + Monaco Editor (editable when the user is solving a problem, read-only when displaying a finished submission).

**Backend stack:** Hono server + Drizzle ORM + better-sqlite3 (file-based, `data/codesense.db`). Vercel AI SDK as the abstraction over AI providers. SQLite for `generated_problems`, `submissions`, `battles`. Curated problems live as JSON files in `data/problems/`, not the DB. Server-side code-execution sandbox uses Node `vm` + `esbuild` for TypeScript transform.

**State + nav:** TanStack Query handles all server state (no Redux, no Zustand for fetched data). Component-local state with `useState` is fine. URL is the source of truth for "what page am I on" — read via router, don't duplicate in state.

**AI layer (critical separation):** All AI calls go through `apps/api/src/services/ai/` which exposes one interface (`generateProblem`, `scoreCode`, `adjudicateBattle`). Concrete providers (`GoogleProvider`, `MockProvider`, future `AnthropicProvider`/`OpenAIProvider`/`OllamaProvider`) are swapped via env var `AI_PROVIDER`. The web app never calls AI providers directly — always via the api.

**Demo default: Google Gemini.** Phase 0 demo uses Gemini 2.0 Flash for problem generation + code scoring and Gemini 2.5 Flash for feedback/adjudication — best free-tier quota for development. `MockProvider` is the default during local dev to avoid burning quota. Switch to `google` only when testing real scoring or demoing.

**Two product modes:**

- **Judge mode** (single player): User picks a curated problem OR generates a new one (`POST /api/problems/generate`). User writes code in Monaco. Submits via `POST /api/submissions`. Server runs code in vm sandbox against hidden tests, AI scores quality across 5 dimensions (correctness 50, complexity 15, readability 10, edge cases 15, idiomatic 10) plus problem-specific rubric insights, persists to `submissions` table.
- **Battle mode** (two-player async): Host creates battle (`POST /api/battles`) — invite URL shared. Opponent joins via the URL (`POST /api/battles/:id/join`). Each player has a per-player budget (default 30 min) that ticks once they open the battle. Each submits independently. Once both submit, AI adjudicates winner via `adjudicateBattle`. Higher quality wins; ties broken by submit time.

**Sandbox (security-relevant):** `apps/api/src/services/sandbox/runner.ts` uses Node's built-in `vm` module with a frozen sandbox (no `require`, no `process`, no `fs`, no network). User TypeScript is transformed via `esbuild`'s in-memory `transform()` API. Each test case runs with a 1500ms timeout. Phase 0 trust model assumes a local single user — `vm` is not a hardened isolate. If we ever expose this multi-tenant, swap to `isolated-vm` or container-based execution.

**Session model:** No auth in Phase 0. Client generates a UUID on first visit, stores in `localStorage` as `sessionId`, sends with every request as `x-session-id` header. All submissions and battles are scoped by sessionId. Battles attach `hostSessionId` and `opponentSessionId` — opponent gets the URL out-of-band.

**Static problem files:** `data/problems/*.json`. One file per curated problem. Server reads at request time (cached after first load). Schema enforced via Zod parser in `apps/api/src/services/problems.ts`. New shape includes `starterCode`, `functionName`, `testCases` (with `hidden:bool`), and `rubric` (dimensions + insights). Hidden tests are stripped server-side before sending the problem to the client.

---

## Subagent orchestration (mandatory)

This repo uses 4 scoped subagents under `.claude/agents/`. **Dispatch in parallel via the Task tool** for any non-trivial task — do not handle inline.

**Auto-routing rules — apply on every user request without being asked:**

1. Read the request, infer which paths/areas it touches.
2. Match path → agent using the table below. If multiple match, dispatch in parallel in a single message.
3. Always pre-route through `architect` for: new dependency, new package, schema change, AI interface change, anything that may cross package boundaries, anything classified R0/R1.
4. State the routing decision in one line, then dispatch via Task tool. Do not implement inline unless the change is trivial (≤5 lines, single file, no boundary impact).

| Path / signal                                                                          | Agent                               |
| -------------------------------------------------------------------------------------- | ----------------------------------- |
| `apps/web/**`                                                                          | `frontend_engineer`                 |
| `apps/api/**` excluding `src/services/ai/**`                                           | `backend_engineer`                  |
| `apps/api/src/services/ai/**`, scoring/judging, prompts                                | `ai_specialist`                     |
| `packages/shared/**`, `pnpm-workspace.yaml`, cross-package, deps, schema, AI interface | `architect` first, then implementer |

| Agent               | Owns                                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `architect`         | Layering, package boundaries, AI provider abstraction, scoring flow design (diagnose only)                       |
| `frontend_engineer` | Pages, components, shadcn/ui, Tailwind, routing, TanStack Query hooks, Monaco config (edits)                     |
| `backend_engineer`  | Hono routes, Drizzle schema/queries, problem JSON loading, session handling (edits)                              |
| `ai_specialist`     | Vercel AI SDK integration, provider implementations, prompts for rubric matching, scoring formula tuning (edits) |

**Routing:** see `projectscope.md` § Build Phases for what belongs where. Always state the routing decision in one line before dispatching. Each agent prompt must be self-contained (target paths, original ask, expected report shape).

---

## Critical gotchas

- **Rubric and hidden tests are server-side only.** Any client-bound problem response (`GET /api/problems/curated/:id`, `GET /api/problems/generated/:id`, the problem inside a battle) must strip `rubric` and any test case marked `hidden: true` before responding. Leaking either breaks the scoring premise.
- **Sandbox is the source of truth.** Client may run tests in a worker for live feedback (Phase 1+), but the server's `runUserCode` results are what get scored and persisted. Never trust `clientResults` for scoring.
- **AI provider abstraction must hold.** No `import { google } from '@ai-sdk/google'` outside `apps/api/src/services/ai/providers/`. Swappability is the whole point. Mock provider must always work without keys so the entire app runs offline during dev.
- **Web can't import Node-only modules.** No `better-sqlite3`, `fs`, `path`, `vm` in `apps/web/`. Cross the boundary via the API only.
- **Shared types stay pure.** `packages/shared/` has zero runtime deps — types only. No Zod schemas there (Zod lives api-side).
- **Monaco is editable for the solver, read-only for everyone else.** Editable when the user is the solver in Judge mode or Battle mode (their own panel). Read-only for displaying past submissions, the opponent's code post-reveal, and any "view past attempt" surface. Default `readOnly: true` when in doubt.
- **SQLite file is local-only.** `data/codesense.db` is gitignored. Never commit. Migrations run via Drizzle, not by hand.
- **shadcn components are copy-paste, not npm.** Generated into `apps/web/src/components/ui/`. Edit them freely — they're yours, not a dependency.
- **Tailwind v4 config is CSS-first.** Tokens live in `apps/web/src/styles/globals.css` via `@theme`, not `tailwind.config.ts`. Don't try to use the v3 JS config pattern.
- **AI calls per submit are bounded.** Each submission triggers exactly one `scoreCode` call. Each battle adjudication triggers at most one `adjudicateBattle`. Don't loop calls.
- **Battle polling, not websockets.** The web client polls `GET /api/battles/:id` every 5s while waiting on the opponent. Server is single-process; do not introduce a socket layer in Phase 0.
- **No floating-point math on scores.** Round at the API boundary before sending. Don't let `0.1 + 0.2` artifacts leak to the UI.
- **Gemini free tier has rate limits.** ~15 RPM, ~1500 requests/day per model. During dev, use `MockProvider`. Use `google` only when intentionally testing real AI behavior.
- **Don't burn quota on hot reload.** Hono dev server can re-trigger requests on file changes — guard expensive AI calls behind explicit user action, not module-level execution.

---

## DO NOT

- **Never** expose the rubric or hidden test cases to the client. `GET /api/problems/curated/:id`, `GET /api/problems/generated/:id`, and the problem embedded inside a battle response all strip both server-side.
- **Never** call AI providers from the web app. All AI goes through the api routes (`/api/problems/generate`, `/api/submissions`, `/api/battles/*`).
- **Never** import `@ai-sdk/google`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, etc. outside `apps/api/src/services/ai/providers/`. Use the `AIService` interface.
- **Never** import Node-only modules (`fs`, `path`, `vm`, `better-sqlite3`, `esbuild`) in `apps/web/`.
- **Never** trust `clientResults` for scoring. The server re-runs every test case in its own sandbox and that result is the scored truth.
- **Never** put Zod schemas or runtime code in `packages/shared/` — types only.
- **Never** use `any` — if a type is unknown, use `unknown` and narrow.
- **Never** use raw `fetch` in components — wrap with TanStack Query (`useQuery` / `useMutation`).
- **Never** bypass shadcn/ui's component layer with raw HTML when a component exists. Use `<Button>`, not `<button className="...">`.
- **Never** hardcode colors or fonts — use Tailwind tokens defined in `globals.css`.
- **Never** use `Navigator` / `window.location` for routing — use the router's `navigate` / `<Link>`.
- **Never** commit `.env`, `data/codesense.db`, or `data/problems/*.json` with rubrics that leak hidden test answers in unrelated fields.
- **Never** widen the sandbox surface (don't add `require`, `process`, `fs`, network) without an explicit security review.
- **Never** install a new dependency without justifying it. Check if shadcn, Tailwind, or stdlib already covers it.
- **Never** edit `apps/web/src/components/ui/*` and then later run `npx shadcn add` for the same component without warning — it overwrites.

---

## Working rules (mandatory)

**Assumptions explicit.** If context missing, state the assumption before acting. Don't hallucinate hidden infra or invent unspecified services.

**Evidence before assertions.** Never claim a change is complete without running verification. "I edited the file" is not done — "I edited the file and here's the `pnpm typecheck` / `pnpm dev` output" is done. No "should work now."

**Surface concerns before major change:**

- Blast radius if this goes wrong?
- What assumptions are we making?
- Reversibility path?
- What are we NOT seeing because of momentum?

**Track scope drift.** Flag when:

- "Just one more thing" accumulates
- Nice-to-haves get treated as must-haves
- Ask was "fix bug X" but we're now "refactoring the entire module"

**Reversibility tiers:**

- **R0 (irreversible)** — STOP. Ask before proceeding. (deleting `data/codesense.db`, dropping tables, force-pushing, deleting branches, mass-deleting problem files)
- **R1 (costly to reverse)** — Do it, but say why first. (schema migrations, dependency upgrades, changing AI provider interface, renaming routes already used)
- **R2 (easily reversed)** — Just do it. (local file edits, new components, refactors with green typecheck, adding tests)

---

## Quality gates (must pass before merge)

| Gate            | Requirement                                                                                                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Correctness** | `pnpm typecheck` clean (zero errors) · `pnpm lint` clean · `pnpm dev` starts without runtime errors · core flows work end-to-end with MockProvider: (1) Home → Curated/Generated → Play → Submit → Result, (2) Home → Battle (host) → invite URL opens for opponent → both submit → BattleResult |
| **Security**    | No API keys committed (`.env` in `.gitignore`) · rubric and hidden tests never in client-bound responses · sessionId is opaque (no PII) · CORS configured to localhost only · sandbox cannot reach `process`, `fs`, network, or `require`                                                        |
| **Type safety** | No `any` outside isolated, commented escape hatches · API request/response types live in `packages/shared/` · Drizzle inferred types used, not hand-written                                                                                                                                      |
| **Performance** | No N+1 DB queries · multi-model AI calls parallelized · Monaco bundle code-split (lazy import) · TanStack Query cache configured (don't refetch on every focus during dev)                                                                                                                       |

---

## Configuration touch-points

- `apps/api/.env` — `AI_PROVIDER` (default `mock` for dev, `google` for demo) · `GOOGLE_GENERATIVE_AI_API_KEY` (from [aistudio.google.com](https://aistudio.google.com), free) · optional alternates: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `OLLAMA_BASE_URL`
- `apps/api/src/db/schema.ts` — Drizzle schema for `generated_problems`, `submissions`, `battles`
- `apps/api/src/services/ai/index.ts` — AI provider selection logic
- `apps/api/src/services/sandbox/runner.ts` — vm-based code execution sandbox (security-relevant)
- `apps/api/src/services/{problems,generated-problems,submissions,battles}.ts` — domain services
- `apps/web/src/styles/globals.css` — Tailwind v4 `@theme` tokens (colors, fonts, spacing)
- `apps/web/src/lib/api.ts` — API client base URL + TanStack Query setup
- `apps/web/src/router.tsx` — TanStack Router routes (Home, Play, Result, Battle, BattleResult, History)
- `data/problems/*.json` — curated problem content + rubrics + hidden tests (none leave the server)
- `pnpm-workspace.yaml` — workspace package list

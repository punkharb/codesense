# CodeSense

The code judge that scores how you think. Solve curated problems or AI-generated ones, get a five-axis quality score, duel a friend in async battles.

## Live demo

- **GitHub Pages (frontend showcase):** [punkharb.github.io/codesense](https://punkharb.github.io/codesense/) — landing + `/docs/scoring` render. Sign-in / dashboard / battles fail (no API). Auto-deploys from `main` via `.github/workflows/pages.yml`.
- **Render (full app, demo data):** instructions in [DEPLOY.md](./DEPLOY.md). Free tier — sleeps 15 min idle, SQLite wipes on restart, 30s cold start.

## CI / CD (GitHub-only)

Three workflows fire on every push to `main`:

| Workflow      | What it does                                                          |
| ------------- | --------------------------------------------------------------------- |
| `ci.yml`      | typecheck · lint · test · format:check                                |
| `release.yml` | builds Docker image, pushes to `ghcr.io/punkharb/codesense:latest`    |
| `pages.yml`   | builds SPA with `VITE_BASE_PATH=/codesense/`, deploys to GitHub Pages |

No external CD provider. Image is pull-and-run anywhere.

## Stack

- **Web**: Vite 6 · React 19 · TypeScript · Tailwind v4 · TanStack Router/Query · Monaco Editor
- **API**: Hono · Drizzle ORM · better-sqlite3 · Vercel AI SDK · jose (JWT) · pino · Stripe · Resend
- **Sandbox**: `node:vm` + esbuild for JS/TS, subprocess for Python/Java
- **Workspace**: pnpm 9 · Node 20 · TypeScript strict

## Run locally

```bash
pnpm install
cp .env.example apps/api/.env   # adjust as needed
pnpm --filter api db:migrate
pnpm dev                        # web on 5173, api on 3000
```

Default `AI_PROVIDER=mock` works without keys. Switch to `google` with a Gemini key from aistudio.google.com.

## Quality gates

```bash
pnpm typecheck    # tsc --noEmit across workspace
pnpm lint         # eslint flat config
pnpm test         # vitest
pnpm format:check # prettier
```

CI runs all four on every PR + push to main (`.github/workflows/ci.yml`).

## Deploy

See [DEPLOY.md](./DEPLOY.md). Push to `main` → GitHub Actions → Fly.io. Single container, SQLite on volume.

## Project layout

```
apps/
  api/           Hono + Drizzle backend
    src/routes/        REST endpoints
    src/services/      problems, submissions, battles, ai/, auth/, daily, streaks, achievements, elo, billing, quota
    src/middleware/    request-id, identity, rate-limit, quota, usage-context
    src/lib/           env, logger, http-error, error-handler, jwt, observability
    src/db/            Drizzle schema, client, migrate
    drizzle/           SQL migrations
  web/           Vite + React frontend
    src/pages/         Landing, DocsScoring, SignIn, AuthVerify, Pricing, Home (dashboard), Play, Result, Battle, BattleResult, History, Daily, Profile, Leaderboard, SettingsBilling
    src/components/    UI components, Tour, Tooltip, ShareCard, UpgradePrompt, ShortcutsPanel, etc
    src/hooks/         TanStack Query hooks per domain
    src/lib/           api client, session, analytics, sentry
packages/
  shared/        TypeScript types shared between web and api (no runtime deps)
data/
  problems/      Curated problem JSON
  codesense.db   SQLite (gitignored, local only)
```

## Mode flags

- `AI_PROVIDER`: `mock` | `google` | `anthropic` | `openai` | `ollama`
- `EMAIL_PROVIDER`: `stub` (logs link to `data/auth-links.log`) | `resend`
- `SANDBOX_MODE`: `vm` (current) | `isolated` (reserved for isolated-vm migration)

Full env variable reference in [.env.example](./.env.example).

## License

Private — all rights reserved (until further notice).

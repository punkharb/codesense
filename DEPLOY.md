# Deploy

## What ships automatically

GitHub Actions does **two free things** on push to `main`:

1. **CI** (`.github/workflows/ci.yml`) — typecheck + lint + test + format gate.
2. **Release image** (`.github/workflows/release.yml`) — builds a Docker image and pushes to `ghcr.io/punkharb/codesense:latest` (GitHub Container Registry, free for private repos).

That image is the artifact. Render handles hosting (below).

## Live demo on Render free

`render.yaml` blueprint at repo root — auto-deploys from `main`.

**One-time setup:**

1. Sign up at [render.com](https://render.com) — no credit card needed for free plan.
2. **New → Blueprint** → connect GitHub → pick `punkharb/codesense`.
3. Render reads `render.yaml`, creates the service. First deploy: ~5 min.
4. Once live, copy the URL Render assigns (e.g. `https://codesense.onrender.com`).
5. In Render dashboard → service → **Environment** → set:
   - `PUBLIC_WEB_URL` = `https://codesense.onrender.com`
   - `CORS_ORIGINS` = `https://codesense.onrender.com`
6. **Manual Deploy → Deploy latest commit** to redeploy with the values.

After that: every push to `main` auto-deploys (Render watches the repo via webhook).

**Free tier reality:**

- App sleeps after 15 min idle. First hit after sleep takes ~30s to wake (cold start).
- **No persistent disk.** SQLite at `/tmp/codesense.db` is wiped on every cold start / deploy. Users, submissions, battles, history — all reset.
- 750 free build/run hours per month.
- `EMAIL_PROVIDER=stub` — magic links log to Render's runtime logs (not real inbox). Sign-in still works: copy link from Render logs and paste in browser.
- `AI_PROVIDER=mock` by default. Switch to `google` in dashboard with `GOOGLE_GENERATIVE_AI_API_KEY` for real scoring.

Use Render free for **demo / showcase**, not real users. Move to paid disk + Fly / your VPS for production.

## Why no truly-free always-on backend

The app needs all of these at once:

- Long-running Node.js server
- Persistent disk for SQLite (`/data/codesense.db`)
- Python and Java binaries for the sandbox subprocess runners

Free static hosts (GitHub Pages, Vercel free, Cloudflare Pages) don't run any of that. Free serverless tiers (Workers, Lambda) can't keep SQLite file state and can't spawn subprocesses. Render free works but wipes data + spins down. Railway dropped its free tier. The realistic always-on path is **$0-5/mo on Fly.io's tiny machine** — not literally free, but the closest with persistence.

## Pull and run the image

Anywhere with Docker:

```bash
docker login ghcr.io -u <your-github-username>
docker pull ghcr.io/punkharb/codesense:latest

docker run -d --name codesense \
  -p 3000:3000 \
  -e JWT_SECRET=$(openssl rand -hex 32) \
  -e PUBLIC_WEB_URL=http://localhost:3000 \
  -e CORS_ORIGINS=http://localhost:3000 \
  -e AI_PROVIDER=mock \
  -v codesense_data:/data \
  ghcr.io/punkharb/codesense:latest
```

Open `http://localhost:3000`.

## Optional: Fly.io ($0-5/mo tiny machine)

The repo includes `fly.toml` ready for Fly.io. Steps:

```bash
fly auth login
fly apps create codesense
fly volumes create codesense_data --region iad --size 1

fly secrets set \
  JWT_SECRET=$(openssl rand -hex 32) \
  PUBLIC_WEB_URL=https://codesense.fly.dev \
  CORS_ORIGINS=https://codesense.fly.dev \
  AUTH_COOKIE_SECURE=1

fly deploy   # uses the same Dockerfile
```

Fly's auto-stop machine will idle to ~$0 with no traffic. To wire CD via GitHub: add a deploy job calling `flyctl deploy --remote-only` with `FLY_API_TOKEN` secret. Not enabled by default.

## Optional: self-host on any VPS

```bash
# On the VPS (Ubuntu/Debian):
apt install -y docker.io
docker login ghcr.io
docker pull ghcr.io/punkharb/codesense:latest

mkdir -p /opt/codesense/data
docker run -d --name codesense --restart unless-stopped \
  -p 80:3000 \
  --env-file /opt/codesense/.env \
  -v /opt/codesense/data:/data \
  ghcr.io/punkharb/codesense:latest
```

Put a real cert in front (Caddy / Traefik / nginx + certbot).

## Production env vars

Required overrides for any non-local deploy (set in fly secrets, docker `--env-file`, or platform UI):

| Var                                                                                            | Why                                                         |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `JWT_SECRET`                                                                                   | Signed sessions. 32+ random bytes. **Never commit.**        |
| `PUBLIC_WEB_URL`                                                                               | Used in magic-link emails. e.g. `https://codesense.fly.dev` |
| `CORS_ORIGINS`                                                                                 | Comma-separated allowed origins.                            |
| `AUTH_COOKIE_SECURE=1`                                                                         | HTTPS-only cookie.                                          |
| `AI_PROVIDER=google` + `GOOGLE_GENERATIVE_AI_API_KEY`                                          | Real scoring. Free Gemini tier 1500 req/day.                |
| `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + `EMAIL_FROM`                                      | Real magic-link emails. Stub provider works for testing.    |
| `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` + `STRIPE_PRICE_MONTHLY` + `STRIPE_PRICE_YEARLY` | Pro subscriptions. Skip if you don't sell yet.              |
| `SENTRY_DSN`                                                                                   | Error tracking. Optional.                                   |

See `.env.example` for the full list.

## Sandbox note

Production uses `node:vm` for JS/TS execution and subprocesses for Python/Java. See `apps/api/src/services/sandbox/js-runner.ts`. Before scaling to public multi-tenant traffic, swap to `isolated-vm` (env flag `SANDBOX_MODE=isolated` reserved).

## Backup

`pnpm --filter api db:backup` writes daily/weekly snapshots to `data/backups/`. Schedule a host-side cron (or `fly ssh console -C "cd /app && node apps/api/dist/jobs/backup.js"`) to run nightly.

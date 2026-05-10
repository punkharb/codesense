# Deploy — Fly.io

Single-container deploy: Hono API + Vite SPA built into one image, SQLite on persistent volume.

## One-time setup

1. Install flyctl locally:

   ```
   iwr https://fly.io/install.ps1 -useb | iex   # Windows
   curl -L https://fly.io/install.sh | sh        # macOS/Linux
   ```

2. Authenticate:

   ```
   fly auth login
   ```

3. Create the app (matches `app = "codesense"` in `fly.toml`):

   ```
   fly apps create codesense
   ```

4. Create persistent volume for SQLite (matches `[[mounts]]`):

   ```
   fly volumes create codesense_data --region iad --size 1
   ```

5. Set production secrets (replace placeholders):

   ```
   fly secrets set \
     JWT_SECRET=$(openssl rand -hex 32) \
     EMAIL_PROVIDER=resend \
     RESEND_API_KEY=re_xxx \
     EMAIL_FROM=hello@codesense.app \
     SENTRY_DSN= \
     STRIPE_SECRET_KEY=sk_live_xxx \
     STRIPE_WEBHOOK_SECRET=whsec_xxx \
     STRIPE_PRICE_MONTHLY=price_xxx \
     STRIPE_PRICE_YEARLY=price_xxx \
     AI_PROVIDER=google \
     GOOGLE_GENERATIVE_AI_API_KEY=AIxxx
   ```

   Public, non-secret values (PORT, NODE_ENV, CORS_ORIGINS, PUBLIC_WEB_URL, AUTH_COOKIE_SECURE) live in `fly.toml [env]`.

6. Generate a deploy token for GitHub Actions:

   ```
   fly tokens create deploy -x 999999h
   ```

   Copy the token, then in GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `FLY_API_TOKEN`
   - Value: (paste token)

## Deploy

- **Manual** from local: `fly deploy`
- **Automatic** on push to `main`: GitHub Actions workflow `.github/workflows/deploy.yml` runs CI then `flyctl deploy --remote-only`.
- **Manual via GH**: Actions tab → Deploy → Run workflow.

## Custom domain

```
fly certs create codesense.app
fly certs create www.codesense.app
```

Then update DNS (Fly shows the records to add). Update `fly.toml [env]`:

- `CORS_ORIGINS = "https://codesense.app"`
- `PUBLIC_WEB_URL = "https://codesense.app"`

Redeploy.

## Observability

- Live logs: `fly logs`
- SSH into machine: `fly ssh console`
- DB peek: `fly ssh console -C "ls -la /data"`

## Backup

The image bundles `pnpm db:backup`. Run on the running machine via SSH or schedule a daily Fly machine restart. (Future: GH Action that exports `/data/codesense.db` via `fly ssh sftp get`.)

## Sandbox note

Production uses `node:vm` for JS/TS execution and subprocesses for Python/Java. See `apps/api/src/services/sandbox/js-runner.ts`. Before scaling to public multi-tenant traffic, swap to `isolated-vm` (env flag `SANDBOX_MODE=isolated` reserved).

# Deployment Guide: Google Cloud Run

BeerVote runs as one container on **Cloud Run**. The container serves the built React app, the REST API and the WebSocket on the same port. Data lives in Supabase (Postgres).

| Item           | Value                                                           |
| -------------- | --------------------------------------------------------------- |
| GCP project    | `beer-vote-82320`                                               |
| Region         | `us-central1`                                                   |
| Service        | `beer-voter`                                                    |
| Image registry | Artifact Registry repo `beer-voter` (keeps the 3 newest images) |
| Build          | Cloud Build, `cloudbuild.yaml` (build, push, deploy)            |
| Secrets        | Secret Manager, mounted as env vars at deploy time              |
| Database       | Supabase (`users`, `events`, `options`, `votes`, `comments`)    |
| Instances      | 0 to 1 (see [Scaling](#scaling-and-redis))                      |

The older Compute Engine VM and Firebase App Hosting setups are retired. `firebase.json` and `src/firebase.ts` are leftovers and are not used by the deploy.

---

## Deploy (every release)

Run this in **your own terminal** (it needs your `gcloud` login):

```bash
git checkout main && git pull
./scripts/deploy-cloudrun.sh
```

The script runs `gcloud builds submit --config cloudbuild.yaml` and prints the service URL at the end. A build takes a few minutes.

Before you deploy, the checks from `AGENTS.md` should be green: `npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npx vitest run`, `npm run ui:audit`, `npm run e2e`. CI runs the same.

### What the build does

1. `docker build` with the public `VITE_*` client IDs passed as build args (Vite bakes them into the bundle, so a changed ID needs a new build, not just a new secret version).
2. Pushes the image to Artifact Registry.
3. `gcloud run deploy beer-voter` with: port 8080, 1 CPU, 512 MiB, `--allow-unauthenticated`, `--min-instances=0`, `--max-instances=1`, `--concurrency=250`, `--timeout=3600`, `NODE_ENV=production`, and the secrets below.

The image runs `npm start`, which uses `tsx` at runtime, so `tsx` must stay in `dependencies` (not `devDependencies`). The Dockerfile installs production dependencies only.

### Verify after a deploy

```bash
URL=$(gcloud run services describe beer-voter --region us-central1 --project beer-vote-82320 --format='value(status.url)')
curl -s "$URL/api/ping"
```

Expected: `{"status":"ok","storage":"supabase",...}`.

- `storage: "local"` means `SUPABASE_URL` or `SUPABASE_KEY` is missing.
- `storage: "local-fallback"` means Supabase is configured but failed to load (often a missing table). New data is lost on restart. Check the logs.

Then open the URL, sign in, create an event, and vote from a second browser to see the real-time update.

---

## First-time setup

### 1. Create GCP resources

```bash
./scripts/deploy-cloudrun.sh --setup
```

This enables the APIs (Cloud Run, Cloud Build, Artifact Registry, Secret Manager), creates the image repo with a cleanup policy, and gives the Cloud Build and compute service accounts the roles they need.

### 2. Create the secrets

Secret Manager names used by `cloudbuild.yaml`:

| Secret                                           | Used by    | Notes                                              |
| ------------------------------------------------ | ---------- | -------------------------------------------------- |
| `SUPABASE_URL`, `SUPABASE_KEY`                   | Server     | Use the **service role** key                       |
| `JWT_SECRET`                                     | Server     | Long random string. Changing it signs everyone out |
| `GOOGLE_CLIENT_ID`                               | Server     | Same value as `VITE_GOOGLE_CLIENT_ID`              |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`       | Server     | GitHub OAuth app                                   |
| `VITE_GOOGLE_CLIENT_ID`, `VITE_GITHUB_CLIENT_ID` | Build only | Public IDs, read by Cloud Build and baked in       |

Create or update one without echoing the value into your shell history:

```bash
# first time
gcloud secrets create NAME --replication-policy=automatic --project beer-vote-82320
# every time (paste the value, then press Ctrl-D)
gcloud secrets versions add NAME --data-file=- --project beer-vote-82320
```

The deploy uses `:latest`, so a new version is picked up by the next deploy (or `gcloud run services update beer-voter --region us-central1` to restart with it). Never paste secrets into chat, commits or `.env.example`.

### 3. Create the database tables

The app does not create tables. Apply the SQL files in `supabase/migrations/` in order, using the Supabase SQL editor or `supabase db push`. The `users` table (`20261222090000_create_users_table.sql`) is required: without it the server silently falls back to the local file.

### 4. OAuth settings

Use the Cloud Run URL (or your custom domain) as `<URL>`:

- **Google** (Cloud Console, APIs & Services, Credentials, your OAuth client)
  - Authorized JavaScript origins: `<URL>`
  - Authorized redirect URIs: `<URL>/api/auth/google/callback`
- **GitHub** (Developer Settings, OAuth Apps)
  - Authorization callback URL: `<URL>/api/auth/github/callback`

---

## Scaling and Redis

`--max-instances=1` is deliberate. The event cache and the list of WebSocket clients live in the instance's memory. With two instances, a vote made on one would not reach people connected to the other.

To scale out, set `REDIS_URL` (add it as a secret and to `--set-secrets` in `cloudbuild.yaml`), then raise `--max-instances`. The server publishes WebSocket events through Redis pub/sub (`server/redis.ts`, channel `beervote:ws:events`) when `REDIS_URL` is set. Cloud Run needs a network path to Redis (for example Memorystore through a VPC connector).

Cloud Run closes WebSocket connections after at most 60 minutes. The client reconnects on its own after 3 seconds.

---

## Operations

| Task                   | Command                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Read recent logs       | `gcloud run services logs read beer-voter --region us-central1 --project beer-vote-82320 --limit 100`                        |
| List revisions         | `gcloud run revisions list --service beer-voter --region us-central1 --project beer-vote-82320`                              |
| Roll back              | `gcloud run services update-traffic beer-voter --to-revisions=<REVISION>=100 --region us-central1 --project beer-vote-82320` |
| Current URL            | `gcloud run services describe beer-voter --region us-central1 --project beer-vote-82320 --format='value(status.url)'`        |
| Run production locally | `npm run build && npm start` (needs a `.env`; without Supabase it uses `server/db.json`)                                     |

---

## Troubleshooting

- **Container failed to start on PORT 8080:** the process crashed before listening. Read the revision logs. Past cause: `tsx: command not found` because `tsx` was in `devDependencies`.
- **`/api/ping` says `local-fallback`:** Supabase is set but loading failed. Check that every migration was applied and that `SUPABASE_KEY` is the service role key.
- **New data disappears after a while:** the instance restarted while running on the local file. Fix Supabase first.
- **Google or GitHub sign-in fails with a redirect error:** the callback URL in the OAuth app does not match `<URL>` exactly (scheme, host, path).
- **Everyone was signed out:** `JWT_SECRET` changed, or it was missing and the server generated a random one on start. Set it as a secret.
- **A changed Client ID has no effect in the browser:** the `VITE_*` IDs are baked in at build time. Deploy again.
- **`gcloud` asks for login or cannot read credentials:** run the script in your own terminal. Automated agents in a sandbox cannot read your gcloud credentials.

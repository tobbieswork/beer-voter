---
inclusion: fileMatch
fileMatchPattern: '{Dockerfile,cloudbuild.yaml,DEPLOYMENT.md,scripts/deploy-cloudrun.sh,supabase/migrations/**}'
---

# Deploy (Cloud Run)

Full guide: [DEPLOYMENT.md](../../DEPLOYMENT.md). This file is the short version for agents.

## Facts

- Project `beer-vote-82320`, region `us-central1`, service `beer-voter`. One container serves the React build, REST API and WebSocket on `$PORT` (8080).
- Release = `./scripts/deploy-cloudrun.sh` (Cloud Build: docker build, push, `gcloud run deploy`). **The user runs it in their own terminal.** An agent sandbox cannot read gcloud credentials, so do not try; finish the work, push `main`, and ask the user to deploy.
- Secrets live in Secret Manager (`SUPABASE_URL`, `SUPABASE_KEY`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, plus build-time `VITE_GOOGLE_CLIENT_ID`, `VITE_GITHUB_CLIENT_ID`). The user sets them. Never print, paste or commit a value; check only that a version exists.
- Database is Supabase. Migrations in `supabase/migrations/` are applied by hand; the app creates no tables.
- `--max-instances=1` on purpose (in-memory cache and WS client list, Redis off). Do not raise it without `REDIS_URL`.

## Before you say "ready to deploy"

1. Gates pass: `npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npx vitest run`, `npm run ui:audit`, `npm run e2e`.
2. `git status` is clean for the files you touched and the commit is on `main` and pushed (push `main` only when the user has said so for this work).
3. If you added a migration, tell the user to apply it **before** deploying.
4. If you changed a `VITE_*` value, the user must redeploy; a new secret version alone does not change the bundle.

## After the user deploys

Check `GET <url>/api/ping`: `storage` must be `supabase`. `local` = Supabase env missing. `local-fallback` = Supabase failed to load (often a missing table), and new data is lost on restart.

## Do not break the image

- `tsx` stays in `dependencies`. `npm start` runs `tsx server/index.ts` and the image installs production dependencies only. Moving it to `devDependencies` makes the container fail to start on PORT 8080.
- `server/` and `tsconfig.json` are copied into the image; `server/db.json` is excluded by `.dockerignore`.
- Do not add Firebase App Hosting or Hosting files back. They were removed, including `firebase.json`, `src/firebase.ts` and the `firebase` npm package.

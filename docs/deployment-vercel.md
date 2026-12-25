# Deploying Amerigam on Vercel

The whole app (React frontend + Express API) runs on one Vercel project and one URL.

| Part | Locally | On Vercel |
|---|---|---|
| Frontend | Vite dev server | Static files from `frontend/dist` |
| API | `tsx watch src/server.ts` | One serverless function, `api/index.ts`, that serves every `/api/*` route |
| Database | SQLite file (`backend/prisma/amerigam.db`) | PostgreSQL (Neon, free tier) |
| Uploaded images | `backend/uploads/` | Vercel Blob |
| Live updates | Socket.IO | Polling every 15 seconds (Vercel has no WebSockets) |

The data model is the same on both. `backend/scripts/prisma-pg.mjs` writes the PostgreSQL copy of the schema during the build.

## 1. Create the project

1. Sign in at <https://vercel.com> with the GitHub account that owns the repository.
2. **Add New → Project**, pick the `Amerigam` repository, then **Import**.
3. Leave **Root Directory** as `./` and **Framework Preset** as *Other*. `vercel.json` already sets the build command, the output folder and the API route.
4. Don't deploy yet. Add the storage and variables first (steps 2 and 3).

## 2. Add the database and image storage

In the project, open **Storage**:

- **Create Database → Neon (Postgres)**, then connect it to the project. This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED` automatically.
- **Create → Blob**, then connect it to the project. This adds `BLOB_READ_WRITE_TOKEN` automatically.

## 3. Environment variables

Open **Settings → Environment Variables** and add these for *Production* (and *Preview* if you use it):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | 48+ random characters. Generate one with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLIENT_ORIGIN` | Your site URL, e.g. `https://amerigam.vercel.app` (comma-separate several) |
| `SEED_ADMIN_PASSWORD` | A strong password for the admin account. The demo password is public in the README. |
| `GOOGLE_CLIENT_ID` | Optional: your Google OAuth Web client ID |
| `VITE_GOOGLE_CLIENT_ID` | Optional: the same value, for the frontend |

`DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN` come from step 2. If you use a Postgres provider other than Neon, set both database URLs yourself; they can be the same value.

## 4. Choose what the live site starts with

The build fills the database only when it is empty, so later deploys never overwrite live data.

**Option A: the same content as your local app (recommended).** This copies your local accounts, posts and headlines, including the client's own posts. Do it once, before the first deploy:

```bash
# 1. export your local data (uses backend/.env, i.e. the local SQLite database)
npm run db:snapshot -w backend

# 2. copy the two database URLs from Vercel (Storage → your Neon database → .env.local tab), then:
#    PowerShell
$env:DATABASE_URL="postgresql://…pooled…"; $env:DATABASE_URL_UNPOOLED="postgresql://…direct…"; $env:SEED_ADMIN_PASSWORD="your-strong-password"
npm run db:import-live -w backend
```

`db:import-live` creates the tables in Neon, imports `backend/prisma/data/snapshot.json`, sets the admin password, and then switches your local Prisma client back to SQLite. Close that terminal afterwards so the live URLs don't stay set.

The snapshot holds e-mail addresses and password hashes. It is git-ignored, so keep it that way.

**Option B: the demo seed.** Skip step 4. The first build runs `prisma/seed.ts` and fills the database with the design accounts, posts, headlines and competitions.

## 5. Deploy

Click **Deploy**, or push to `main`; every push redeploys. The build:

1. installs dependencies,
2. generates the PostgreSQL schema and Prisma client, then runs `prisma db push`,
3. fills the database if it is empty (`prisma/deploy-db.ts`),
4. builds the frontend with `VITE_REALTIME=poll`,
5. copies `backend/uploads` into the static output, if present.

When it finishes, open the URL and sign in. If you used the seed, the member login is `ramaks@amerigam.app` / `Amerigam@123`. The admin login is `admin@amerigam.app` with the `SEED_ADMIN_PASSWORD` you set.

## Notes

- **Schema changes:** edit `backend/prisma/schema.prisma` as usual. The next deploy applies the change with `prisma db push`. If a change would delete data, the build stops instead of losing it.
- **Function limits:** uploads are capped at 5 MB per image (the Vercel request limit is 4.5 MB, so keep photos under that).
- **Images uploaded locally** (`backend/uploads`, git-ignored) aren't on GitHub. Posts that use them show a blank image on the live site, so re-upload those photos there.
- **Self-hosting:** on a normal Node server, `npm run build && npm start` still serves the frontend and the API from one process, with Socket.IO real-time.

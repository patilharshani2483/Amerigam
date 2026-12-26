# Setup guide

## Requirements

- Node.js **20 or newer** (tested on 22) and npm 10+.
- Nothing else. SQLite is embedded. PostgreSQL is optional (see `database-schema.md`).

## 1. Install

From the project root:

```bash
npm install
```

This installs both workspaces (`backend`, `frontend`).

## 2. Configure

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env`:

| Key | Notes |
|---|---|
| `JWT_SECRET` | **Required.** At least 32 random characters, e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `DATABASE_URL` | Default `file:./amerigam.db` (SQLite, relative to `backend/prisma`). |
| `CLIENT_ORIGIN` | Allowed CORS origin(s), comma-separated. Default `http://localhost:5173`. |
| `GOOGLE_CLIENT_ID` | Optional. Enables Continue with Google. |
| `MAX_ACTIVE_HEADLINES` | Default 10. |
| `STARTING_CREDITS` | CAP given on sign-up. Default 1500. |
| `DEMO_LIVE_ACTIVITY` | `true` makes seeded demo members respect, comment, post, reply on boards, predict and follow every ~9 s through the same service code real users hit. **Off** in the shipped `.env` (since 2026-12-24 the client wants the feed to hold only the posts from the design), and always off when `NODE_ENV` is `production` or `test`. |
| `DEMO_LIVE_INTERVAL_MS` | Average gap between demo actions (±40 %). Default 9000. |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_DEMO_PASSWORD` | Used by the seed. Change them for any shared environment. |

`.env` files are git-ignored. The frontend never receives a secret: the only frontend variable is the **public** Google client ID.

### Google sign-in (optional)

1. In Google Cloud Console, open **APIs & Services → Credentials** and create an **OAuth client ID** of type *Web application*.
2. Add `http://localhost:5173` (and your production origin) to **Authorized JavaScript origins**.
3. Put the client ID in **both** `backend/.env` (`GOOGLE_CLIENT_ID`) and `frontend/.env` (`VITE_GOOGLE_CLIENT_ID`).

No client secret is needed: the backend verifies Google's ID token with `google-auth-library`. Without these values the Google button is disabled and says why.

## 3. Database

```bash
npm run setup      # applies migrations and loads the demo data
```

| Demo login | Email | Password |
|---|---|---|
| Member (the mockups' "Ramaks Parmar") | `ramaks@amerigam.app` | `Amerigam@123` |
| Admin | `admin@amerigam.app` | `Admin@12345` |

Other seeded members use the same demo password, with the email `<username without dots>@amerigam.app` (e.g. `maxverstappen@amerigam.app`).

`npm run db:reset -w backend` wipes the database and re-seeds it.

## 4. Run in development

```bash
npm run dev
```

- API: http://localhost:4000 (health check at `/api/health`)
- App: http://localhost:5173 (Vite proxies `/api`, `/uploads`, `/socket.io` to the API)

## 5. Test

```bash
npm test
```

Runs the backend integration tests (Vitest + Supertest) against a throw-away SQLite file. They cover:

- auth, hashing, cookies and validation;
- route protection and admin-only access;
- the six-headline limit;
- posts, Respect and ranking counts, comments and ownership;
- bookings: credit debit, insufficient credits, capacity, mail delivery and ticket verification.

Type checks: `npm run typecheck -w backend` and `npx tsc -p frontend/tsconfig.json --noEmit`.

## 6. Production build

```bash
npm run build                # backend → backend/dist, frontend → frontend/dist
NODE_ENV=production npm start
```

In production the API also serves `frontend/dist` with an SPA fallback, so one process serves the whole app on `PORT`. Checklist:

- Set `NODE_ENV=production`. This enables `Secure` cookies and a strict Content-Security-Policy.
- Serve over HTTPS behind a proxy, and set `CLIENT_ORIGIN` to the public origin.
- Use PostgreSQL and run `npx prisma migrate deploy` on release.
- Use persistent storage, or object storage, for `backend/uploads/`.
- Rotate `JWT_SECRET` and the seed passwords. Don't run the demo seed in production.

## 7. Replacing the imagery

See `asset-mapping.md`. Drop the original files into `frontend/public/assets/` with the same names. To regenerate the crops from the screenshots:

```bash
npm run assets:extract -- --force
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Invalid environment configuration` on start | `JWT_SECRET` is missing or shorter than 32 characters. |
| `EPERM` during `prisma generate` on Windows | Stop the running API first: it locks the Prisma engine file. |
| Port 4000 or 5173 in use | Change `PORT` in `backend/.env`, or start Vite with `--port`, and update `VITE_DEV_API_TARGET` / `CLIENT_ORIGIN`. |
| Google button disabled | Set the client ID in both `.env` files and restart both servers. |

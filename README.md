# Amerigam

A social network for sport, music and culture: headlines, posts and Respect, discussion boards, a public ranking, competitions with tickets and participant passes, predictions, a mailbox, and rich profiles with photos, memories and achievements.

Built from the 36 supplied reference screens (`reference/screens/`) with **React + TypeScript + Vite**, **Express + TypeScript** and **Prisma** (SQLite by default, PostgreSQL-ready).

## Quick start

```bash
npm install
cp backend/.env.example backend/.env    # then set JWT_SECRET (32+ random chars)
cp frontend/.env.example frontend/.env
npm run setup                           # migrate + demo data
npm run dev                             # API :4000, app http://localhost:5173
```

Demo logins:

- Member: `ramaks@amerigam.app` / `Amerigam@123`
- Admin: `admin@amerigam.app` / `Admin@12345`

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | API (tsx watch) + Vite dev server |
| `npm test` | Backend integration tests (Vitest + Supertest, isolated SQLite) |
| `npm run build` | `backend/dist` + `frontend/dist` |
| `npm start` | Production server; also serves the built frontend |
| `npm run assets:extract` | Re-crop imagery from the reference screens |

## Documentation

| Doc | Contents |
|---|---|
| [Project overview](docs/project-overview.md) | Stack, palette, decisions, open questions |
| [Screen documentation](docs/screen-documentation.md) | All 36 screens → routes and components |
| [Application flow](docs/application-flow.md) | Auth, booking, participation, predictions, mailbox |
| [Database schema](docs/database-schema.md) | ERD and tables |
| [API documentation](docs/api-documentation.md) | Every endpoint, envelope, errors, realtime |
| [Asset mapping](docs/asset-mapping.md) | Where each image came from, missing assets, rights |
| [Animation plan](docs/animation-plan.md) | Headline morph, motion system, reduced motion |
| [Responsive plan](docs/responsive-plan.md) | Breakpoints and adaptations |
| [Setup guide](docs/setup-guide.md) | Configuration, Google sign-in, production |
| [Deploying on Vercel](docs/deployment-vercel.md) | One-project Vercel deploy: Neon Postgres, Vercel Blob, env vars, first-deploy data |

## Important before a public launch

The imagery was cropped from the mockups (screenshot quality). The demo seed uses real public figures' names and likenesses and third-party brands, because the mockups do. The Amerigam logo is a placeholder, because the mockups show the Pinterest logo. See [asset mapping](docs/asset-mapping.md).

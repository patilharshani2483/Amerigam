# Amerigam: project overview

Amerigam is a social network built around sport, music and culture. Members post, give **Respect**, join discussion boards, climb a public ranking, book tickets and enter competitions with in-app credits, make predictions, and keep a personal profile with photos, memories and achievements.

This repository is the full-stack implementation of the 36 supplied reference screens (`reference/screens/`).

## Stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, React Router 7, TanStack Query 5 |
| Motion / 3D | Framer Motion 12, GSAP-free imperative rAF for the headline morph, React Three Fiber 9 + drei 10 (lazy, desktop only) |
| Styling | Plain CSS with design tokens (`frontend/src/styles/tokens.css`) |
| Backend | Node 20+, Express 5, TypeScript |
| Database | Prisma 6 ORM, SQLite by default (switch to PostgreSQL by changing the datasource provider and `DATABASE_URL`) |
| Auth | Email + password (bcrypt, cost 12) and Google Identity Services ID tokens. JWT in an `httpOnly`, `SameSite=Lax` cookie |
| Realtime | Socket.IO: new mail and notifications are pushed to `user:<id>` rooms |
| Tests | Vitest + Supertest (backend integration tests on an isolated SQLite file) |

## Repository layout

```
reference/screens/      the 36 supplied mockups (source of truth for the design)
frontend/               React app
  public/assets/        imagery extracted from the mockups (see asset-mapping.md)
  scripts/              extract-assets.mjs: crops the imagery out of the mockups
  src/api/              typed fetch client + endpoint map
  src/components/       common, layout, navigation, feed, comments, headlines,
                        competitions, messaging, profiles, animations
  src/pages/            one folder per module (auth, home, communities, search,
                        competitions, mailbox, profile, admin)
  src/styles/           tokens, global, animations, components, pages, responsive
backend/
  prisma/               schema, migrations, seed (demo data from the mockups)
  src/                  config, middleware, validators, services, controllers, routes, sockets
  tests/                integration tests
docs/                   this documentation
```

## Brand palette

Every colour in the UI comes from the six brand tokens:

| Token | Hex | Use |
|---|---|---|
| Primary | `#151718` | app background (dark theme, as in the mockups) |
| Secondary | `#242628` | surfaces, cards, inputs |
| Main background | `#F4F1ED` | ivory: tickets, passes, light chips, toasts |
| Accent | `#C9313B` | primary actions, active states, ticket bodies, verified badge |
| White | `#FFFFFF` | text |
| Muted | `#A5A5A5` | secondary text |

There is no green, no purple and no decorative gradient. The only gradients are dark-to-transparent fades that keep text readable over imagery. Two places show colours from outside the palette because they are third-party marks or content:

- the Google "G" in **Continue with Google**, required by Google's branding rules;
- the supplied mockup photos and posters themselves.

## Decisions taken where the brief was silent

| Topic | Decision |
|---|---|
| Logo | Client-supplied swirl mark (2026-12-25), traced to `logos/amerigam-logo.svg`; it replaces the Pinterest logo shown in the mockups. |
| Payments | No real payment provider. Tickets, participation fees and prediction stakes are paid in **CAP**, in-app credits (1,500 on sign-up), debited atomically on the server. |
| Points | **AP** are achievement points: competition prizes, +10 for a correct prediction. |
| Verified badge | Accent red instead of the usual blue, to respect the palette. |
| Ranking | Ordered by Respect received, then AP, then join date. The star stat on profiles is prediction accuracy. The ticket stat counts tickets plus participations. |
| Flame icon on posts | Opens the post's discussion (comments). |
| Headline limit | At most **6 active** headlines. Only `ADMIN` users can create, edit or remove them, and the server refuses a 7th active one (`409 HEADLINE_LIMIT`). |
| Database | SQLite for zero-setup local runs. Prisma makes PostgreSQL a one-line switch. |

## Open questions for the product owner

1. Confirm what **AP** and **CAP** stand for. The implementation treats them as points and credits.
2. Should CAP be purchasable? If so, a payment provider (e.g. Stripe) has to be chosen. Its secret keys stay on the server.
3. Is the star stat on profiles meant to be prediction accuracy?
4. The demo seed uses names and likenesses shown in the mockups (well-known athletes and artists), plus brand imagery from the posters. These are fine for a private demo. **Before any public launch they must be replaced with real members' content or licensed imagery.**
5. Several assets were only available as screenshots (see `asset-mapping.md`). High-resolution originals should be supplied.

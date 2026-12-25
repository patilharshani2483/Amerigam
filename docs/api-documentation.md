# API documentation

Base URL: `/api`. In development Vite proxies `/api`, `/uploads` and `/socket.io` to `http://localhost:4000`.

## Conventions

- **Auth.** `POST /auth/login` and `/auth/register` set an `httpOnly` cookie `amg_token` (JWT, 7 days, `SameSite=Lax`, `Secure` in production). A `Authorization: Bearer <jwt>` header is also accepted.
- **Access levels.** "Auth" means signed in. "Admin" means role `ADMIN`. "Optional" means it works signed out, with viewer-specific flags when signed in.
- **Success envelope.** `{ "success": true, "data": …, "meta"?: { "nextCursor": "…" } }`
- **Error envelope.** `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details"?: { "field": ["msg"] } } }`
- **Status codes.** 400 bad request, 401 unauthenticated, 402 insufficient credits, 403 forbidden, 404 not found, 409 conflict (duplicate, capacity, headline limit), 422 validation, 429 rate limited, 503 feature not configured.
- **Pagination.** Cursor-based: `?limit=20&cursor=<id>`. The next cursor is returned in `meta.nextCursor`.
- **Uploads.** `multipart/form-data`. Images only (jpeg, png, webp, gif), 5 MB maximum. Files are served from `/uploads/…`.
- **Rate limits.** Auth endpoints allow 40 requests per 15 minutes per IP. The rest of the API allows 300 per minute.

## Auth: `/auth`

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/config` | public | `{ googleEnabled }` |
| POST | `/check-email` | public | `{ email }` → `{ exists, hasPassword, google }` |
| POST | `/register` | public | `{ email, password (≥8, letter + number), displayName, username, acceptTerms: true }` → 201 `{ user }` |
| POST | `/login` | public | `{ email, password }` → `{ user }`. Wrong credentials give 401 `INVALID_CREDENTIALS`. |
| POST | `/google` | public | `{ credential (Google ID token), acceptTerms? }`. Verified server-side. Returns 503 if `GOOGLE_CLIENT_ID` is unset. |
| POST | `/logout` | public | Clears the cookie. |
| GET | `/me` | optional | `{ user }`, or `{ user: null }` when signed out |

## Health

| GET | `/health` | public | `{ status: "ok", time }` |
|---|---|---|---|

## Headlines

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/headlines` | optional | Active headlines ordered by position (at most 6), each with a `saved` flag. |
| POST | `/headlines/:id/save` | auth | Toggle saved. |
| GET | `/admin/headlines` | admin | `{ items, maxActive }` (including inactive) |
| POST | `/admin/headlines` | admin | Multipart: `title, subtitle?, image (file) or imageUrl, mediaUrl?, linkUrl?, position?, active?`. Returns 409 `HEADLINE_LIMIT` when 6 are already active. |
| PATCH | `/admin/headlines/:id` | admin | Same fields, partial. Re-activating checks the limit. |
| DELETE | `/admin/headlines/:id` | admin | |

## Feed, posts and comments

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/feed` | optional | Paginated posts (not board posts) with author, counts and viewer flags. |
| POST | `/posts` | auth | Multipart `content, layout (FULL or SIDE), image?, communityId?`. Posting to a board needs membership. |
| GET | `/posts/:id` | optional | |
| DELETE | `/posts/:id` | auth | Author or admin. Releases the Respect the post earned. |
| POST | `/posts/:id/respect` | auth | Toggle. You cannot respect yourself (400). Updates the author's `respectCount`. |
| POST | `/posts/:id/repost` | auth | Toggle. |
| POST | `/posts/:id/save` | auth | Toggle. |
| POST | `/posts/:id/share` | auth | `{ to: username, note? }`. Delivered as a mailbox message with the post attached. |
| GET | `/posts/:id/comments` | optional | Paginated top-level comments with replies. |
| POST | `/posts/:id/comments` | auth | Multipart `content, parentId?, image?` |
| POST | `/comments/:id/respect` | auth | Toggle. |
| DELETE | `/comments/:id` | auth | Author or admin. Deletes replies too. |

## Communities (discussion boards)

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/communities/topics` | public | |
| GET | `/communities` | optional | `?featured=1&q=` |
| POST | `/communities` | auth | `{ name, topic, description?, invite: username[] }` (+ optional `icon`). Invitees are notified. |
| GET | `/communities/:slug` | optional | Includes `membership` and `memberCount`. |
| POST / DELETE | `/communities/:slug/join` | auth | Join or leave. The owner cannot leave. |
| GET / POST | `/communities/:slug/comments` | optional / auth | Board conversation. Posting auto-joins. |

## Users, profile and ranking

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/users/contacts` | auth | People you follow or who follow you (share sheet, invites). |
| PATCH | `/users/me` | auth | Multipart `displayName, bio, about, avatar?, hero?` |
| GET | `/users/me/saved` | auth | `{ posts, competitions, headlines }` |
| GET | `/users/:username` | optional | Profile + `stats { respect, accuracy, rank, tickets, points, followers, following }` + `following` |
| POST | `/users/:username/follow` | auth | Toggle. |
| GET | `/users/:username/posts`, `/photos`, `/memories`, `/achievements`, `/communities` | optional | Private memories are visible only to their owner. |
| POST | `/memories` | auth | Multipart `title, note?, image, isPrivate?` |
| DELETE | `/memories/:id` | auth | Owner only. |
| GET | `/ranking` | optional | `{ items: [{ rank, …user, respectCount, points }], me }` |
| GET | `/me/wallet` | auth | `{ credits, points }` |
| GET | `/me/notifications` | auth | `{ items, unread }` |
| POST | `/me/notifications/read` | auth | Marks all as read. |

## Search

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/search` | optional | `?q=&type=all\|person\|post\|competition\|community`. Recorded in history when signed in. |
| GET | `/search/discover` | optional | Search-home mosaic. |
| GET | `/search/suggestions` | public | `?q=` |
| GET / DELETE | `/search/recent` | auth | |

## Competitions, tickets and predictions

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/competitions/categories` | public | |
| GET | `/competitions` | optional | `?category=&saved=1` |
| GET | `/competitions/:slug` | optional | Includes `saved`, `participation`, `myTickets`, `seatsLeft`. |
| POST | `/competitions/:slug/save` | auth | Toggle. |
| POST | `/competitions/:slug/bookings` | auth | `{ persons 1–10, contactName, email, phone, holders[] }`. One transaction: capacity check (409) and atomic credit debit (402 if short). Then creates tickets, mails them with a receipt and notifies. |
| POST | `/competitions/:slug/participations` | auth | `{ fullName, age, city, state, email, phone, type SOLO\|TEAM, teamName? }`. One per user per competition (409). Mails the participant pass. |
| GET | `/bookings/:id`, `/participations/:id` | auth | Owner (or admin). |
| GET | `/tickets/mine` | auth | `{ bookings, participations }` |
| GET | `/tickets/:code` | auth | Verifies a ticket or pass code (owner or admin) → `{ kind, valid, code, holderName, … }` |
| GET | `/predictions` | optional | Markets with totals, pickers, your pick. |
| POST | `/predictions/:id` | auth | `{ pick A\|B, stakeCAP }`. Debits the stake. One pick per market. |

## Mailbox

All mailbox endpoints need auth.

| Method | Path | Notes |
|---|---|---|
| GET | `/mailbox` | `?filter=all\|unread\|starred` |
| GET | `/mailbox/unread-count` | |
| POST | `/mailbox` | `{ to: username[], subject, body }` |
| GET | `/mailbox/:id` | Thread with messages. Marks it read. |
| PATCH | `/mailbox/:id` | `{ starred?, read? }` |
| DELETE | `/mailbox/:id` | Soft delete for you only. A new reply restores it. |
| POST | `/mailbox/:id/messages` | Reply `{ body }` |
| POST | `/mailbox/:id/forward` | `{ to: username[], note? }` |

## Stories: `/stories`

24-hour image stories. The API is kept, but the app no longer shows a Stories tray (removed on 2026-12-24 at the client's request).

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/stories` | optional | Active stories grouped by author: `[{ user, stories: [{ id, imageUrl, caption, createdAt, expiresAt, seen, viewCount? }], hasUnseen, latestAt }]`. Your own group comes first, then authors with unseen stories, newest first. `viewCount` is only sent on your own stories. |
| POST | `/stories` | required | Multipart: `image` (required, JPG/PNG/WebP/GIF ≤ 5 MB), `caption?` (≤ 200). Expires 24 h later. Max 20 active per user; rate limit 30 per 10 min. 400 without an image. |
| POST | `/stories/:id/view` | required | Records a view once per viewer (your own views are ignored). 404 if the story expired. |
| GET | `/stories/:id/viewers` | author or admin | Who viewed it, newest first. 403 for anyone else. |
| DELETE | `/stories/:id` | author or admin | |

## Admin

All admin endpoints need role `ADMIN`.

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/stats` | Counts. |
| GET | `/admin/users` | `?q=` |
| PATCH | `/admin/users/:id` | `{ role?, verified?, creditsDelta? }`. Admins cannot demote themselves. |
| POST / DELETE | `/admin/competitions[/:id]` | Create (multipart with `poster`) or delete. |
| POST | `/admin/predictions` | Create a market. |
| POST | `/admin/predictions/:id/resolve` | `{ result: A\|B }`. Pays winners pro rata from the pool, +10 AP, awards the Oracle badge, notifies. |
| DELETE | `/admin/content/:type/:id` | `type` = post, comment or community. |

## Realtime (Socket.IO)

The client connects to `/socket.io` with the session cookie. The server joins it to `user:<id>` and emits:

| Event | Payload |
|---|---|
| `mail:new` | `{ conversationId }` |
| `notification:new` | the notification |

Public events, sent to everyone:

| Event | Payload | Client reaction |
|---|---|---|
| `post:new` | `{ postId, authorId }` | "N new posts" pill on Home |
| `post:counts` | `{ postId, counts }` | Patches Respect/repost/comment counts in every cached copy of the post |
| `comment:new` / `comment:counts` | ids + counts | Refreshes the thread / patches the count |
| `ranking:changed` | – | Refetches the ranking (throttled) |
| `market:changed` | `{ marketId }` | Refetches prediction markets |
| `competition:changed` | `{ slug }` | Refetches that competition (seats left) |
| `story:new` | `{ authorId, storyId?, deleted? }` | Refetches the stories tray |

The frontend invalidates the matching queries when these events arrive.

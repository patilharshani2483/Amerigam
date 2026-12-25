# Application flow

## Sign-in

```mermaid
flowchart TD
  A[Open any route] --> B{Session cookie valid?\nGET /api/auth/me}
  B -- user --> C[App shell: dock / rail]
  B -- null --> L[/login]
  L --> E[Enter email → POST /auth/check-email]
  E -- exists, has password --> P[Password → POST /auth/login]
  E -- new email --> R[Name, username, password, accept terms → POST /auth/register]
  L --> G[Continue with Google → GIS ID token → POST /auth/google]
  P --> C
  R --> C
  G --> C
  C -->|redirect back| A
```

- The session is a JWT in an `httpOnly` cookie, so no token is ever readable by page scripts.
- Logging out calls `POST /auth/logout`, clears the TanStack Query cache and disconnects the socket.

## Navigation

On mobile, a glass dock sits at the bottom: Home · Search · **+** (composer) · Competitions · Mailbox · Profile. It hides on scroll-down and returns on scroll-up. From 1024 px a left rail replaces it, adding an Explore group: Discussion, Ranking, Predict, Saved, and Admin for admins. The bell in headers opens Notifications.

## Home and headlines

1. `GET /headlines` (at most 6) and `GET /feed` (infinite).
2. The headline stage shows a 3D card stack. Scrolling morphs the cards into the sticky ticker (`animation-plan.md`).
3. Post actions:
   - **Respect, repost, save** are optimistic toggles, rolled back on error.
   - **Flame or comment** opens `/post/:id`.
   - **Share** opens the share sheet. Sending creates a mailbox message for the recipient.
4. The **+** button opens the composer: text, optional image, FULL or SIDE layout. `POST /posts` prepends the new post to the feed.

## Discussion boards

`/discussion` lists boards. Create Board takes a name, topic and invitees (`POST /communities`); invitees get a notification. Inside a board (`/discussion/:slug`), joining is explicit, and posting a comment auto-joins. A board reaching 5 members awards its owner **Founder**.

## Competitions: booking

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend
  participant API
  participant DB
  U->>FE: Competition → Book Ticket
  FE->>API: POST /competitions/:slug/bookings
  API->>DB: tx: count seats, debit credits (gte), create booking + tickets
  API->>DB: system mail with tickets + receipt, notification, Front Row badge
  API-->>FE: 201 booking
  FE->>U: /bookings/:id: Preview 1 (vertical ticket) → Next → Preview 2 (strips) → Next → Mailbox
```

Failures are shown inline with the server's message:

- 402: not enough CAP. The total is also checked live against the wallet before submit.
- 409: sold out.
- 422: field errors, shown under each field.

## Competitions: participation

`POST /competitions/:slug/participations` creates the entry (and charges a fee if one is set). The user then receives a mail with the participant pass. For team entries the mail also carries the team sheet and the quick replies *"Let's discuss on call."* / *"Sure"*. Opening the participate page again redirects to the existing pass.

## Ticket verification

Every QR code encodes `<origin>/tickets/<code>`. Opening it runs `GET /tickets/:code`, which checks ticket codes first and participation codes second. The holder or an admin sees validity, holder, event, gate, seat and class.

## Predictions

`/predict` lists open markets. Picking a side asks for a CAP stake (`POST /predictions/:id`). An admin resolves the market in `/admin`. Winners split the pool in proportion to their stakes and get +10 AP, the **Oracle** badge and a notification.

## Mailbox

`/mailbox` has Inbox, Unread and Starred filters. Inside a thread:

- reply, forward to usernames, star, or delete (soft, per user);
- quick-reply chips send a reply;
- attachments render as live components (ticket strips, receipt, pass, post).

New mail arrives over Socket.IO (`mail:new`) and the list and unread badge refresh.

## Profile

`/u/:username` opens on the full-height stage (Profile 1). The tabs (`?tab=photos|achievements|memories|communities|about`) switch to the card layout: profile card, left tab rail, content, and the right stats pill.

The owner menu offers edit profile (name, bio, about, avatar, hero image), My tickets, Saved, Admin (admins only) and Log out. On other people's profiles the card shows Follow/Connected, Message and Share.

## Achievements

| Badge | Rarity | Trigger |
|---|---|---|
| First Words | easy | First post |
| Voice | easy | First comment |
| Front Row | easy | First booking |
| Suited Up | easy | First participation |
| Golden Helmet | rare | 25 Respect received |
| Oracle | rare | A correct prediction |
| Pole Position | rare | Ranked in the top 3 |
| Founder | rare | Your board reaches 5 members |

Each award creates a notification.

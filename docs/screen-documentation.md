# Screen documentation

Every one of the 36 reference screens (`reference/screens/`) maps to a route and a page component, listed below. With the demo seed loaded and **ramaks@amerigam.app / Amerigam@123** signed in, every screen shows the same data as its mockup.

All routes except `/login`, `/terms` and `/privacy` need a session. Without one they redirect to `/login`, then return to the page you asked for.

## Auth (1)

| Screen | Route | Component | Behaviour |
|---|---|---|---|
| Log in Page | `/login` | `pages/auth/LoginPage.tsx` | Parallax photo collage (3D floating shapes on wide screens), email step, then password (existing account) or register step (new email: name, username, password, terms). Continue with Google uses Google Identity Services when `VITE_GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_ID` are set. Otherwise the button is disabled with an explanation. |

## Home / feed (8)

| Screen | Route | Component | Behaviour |
|---|---|---|---|
| Home Page with Headline | `/` | `pages/home/HomePage.tsx` + `components/headlines/HeadlineStage.tsx` | 3D stack of up to 6 admin headlines. Swipe or drag, dot pager, Watch Now opens the viewer, bookmark saves. |
| Home Page with Headline-1 | `/` (2nd headline) | same | Same stage, second card in front. |
| Home Page with Headline-2 | `/` (3rd headline) | same | Third card. |
| Home Page with Post | `/` scrolled | `HomePage` + `components/feed/PostCard.tsx` | Scrolling morphs the stage into the sticky headline ticker (see `animation-plan.md`). Infinite feed with FULL and SIDE layouts, Respect, repost, save, share, flame → discussion. |
| Discussion board | `/post/:id` | `pages/home/PostPage.tsx` + `components/comments/CommentThread.tsx` | The post with its comment thread, replies, comment Respect, "+" follow (connect), and image or GIF replies. |
| Discussion board-1 | `/discussion` | `pages/communities/DiscussionPage.tsx` | Top Boards tiles, board rows and grid, FAB opens the Create Board panel (name, topic, invite people). |
| Comments | `/discussion/:slug` | `pages/communities/BoardPage.tsx` | A board's conversation. Join or leave. Posting auto-joins the board. |
| Share Preview | `/post/:id?share=1` (or share icon anywhere) | `components/feed/ShareSheet.tsx` | Preview, send to contacts (delivered as a mailbox message with the post attached), WhatsApp / Instagram / X / Facebook links, native Web Share. |

## Search (4)

| Screen | Route | Component | Behaviour |
|---|---|---|---|
| Search Home | `/search` | `pages/search/SearchPage.tsx` | Masonry of people and posts (discover). Suggestions and recent searches drop-down. |
| Search all | `/search?q=…&type=all` | same | Tabs: All / Person / Post / Competition. Person cards show Respect, rank and follow. |
| Ranking Page | `/ranking` | `pages/search/RankingPage.tsx` | Podium hero for the top 3, numbered pill rows, your own row pinned in accent red. |
| Community | `/search?q=…&type=competition` and result cards | `SearchPage` (`CompetitionResult`) | Competition result cards with stats and CTA. |

## Competitions (7)

| Screen | Route | Component | Behaviour |
|---|---|---|---|
| Competition Home | `/competitions` | `pages/competitions/CompetitionsPage.tsx` | Category chips, poster wall, saved ribbon, saved filter. |
| Competion In | `/competitions/:slug` | `CompetitionDetailPage.tsx` | Poster, date/time, tags, prize AP, price CAP, Book Ticket / Participate, about (read more), location with Get Location (Google Maps link), gallery. |
| Book Ticket | `/competitions/:slug/book` | `BookTicketPage.tsx` | Persons drop-down, contact, email, phone, holder names, live total vs wallet. Next books on the server. |
| Participatation | `/competitions/:slug/participate` | `ParticipatePage.tsx` | Solo / team entry, name, age, city, state, email, phone, team name. |
| Prediction 1 | `/predict` | `PredictPage.tsx` | Two-sided market, pickers per side, stake CAP, closes-at. Admins resolve it in `/admin`. |
| Preview 1 | `/bookings/:id` (step 1) | `BookingPreviewPage.tsx` + `TicketVertical` | Vertical red ticket with QR and barcode. |
| Preview 2 | `/bookings/:id` (step 2), `/tickets` | `BookingPreviewPage.tsx`, `TicketsPage.tsx` + `TicketStrip` | Horizontal ticket strips. Next goes to the mailbox where the tickets were delivered. Participant pass: `/participations/:id`. QR codes resolve to `/tickets/:code` (verify). |

## Mailbox (6)

| Screen | Route | Component | Behaviour |
|---|---|---|---|
| Mailbox Home | `/mailbox` | `pages/mailbox/MailboxPage.tsx` + `MailRow` | Inbox / Unread / Starred, attachment previews, star toggle, compose FAB. Realtime arrival through Socket.IO. |
| Mailbox Home-1 | `/mailbox` (scrolled) | same | |
| Mail 1 | `/mailbox/:id` | `pages/mailbox/MailPage.tsx` | Message thread, details drop-down, reply, forward, star, delete. |
| Mail 2 | `/mailbox/:id` (ticket mail) | same + `MailAttachments` | Ticket strips + receipt. |
| Mail 3 | `/mailbox/:id` (participation mail) | same | Participant pass + team sheet, quick replies. |
| Mail 4 | `/mailbox/:id` (reply open) | same | Reply composer. |

## Profile (8)

| Screen | Route | Component | Behaviour |
|---|---|---|---|
| Profile 1 | `/u/:username` | `pages/profile/ProfilePage.tsx` + `ProfileStage` | Full-height hero (photo or illustration) with Respect, accuracy, rank and tickets on parallax blobs. |
| Profile 9 | `/u/:username?tab=photos` | `ProfileCard`, `TabRail`, `StatsPill` | Profile card (follow/connect, message, share, menu) with the left tab rail and the right stats pill. |
| Profile About Page | `?tab=about` | same | Long-form about with mentions and quick facts. |
| Profile With photoes | `?tab=photos` | same | Tilted photo gallery with lightbox. |
| Profile Without Photos | `?tab=photos` (no photos) | same | Empty-gallery illustration. |
| Profile Personal memories | `?tab=memories` | same | Memories (owner can add private or public ones). |
| Profile Achivement Page 1 | `?tab=achievements` | same | Rare / Easy badge rows, locked badges greyed. |
| Profile Achivement page 2 | `?tab=achievements` (badge selected) | same | Badge detail with divider. |

## Dividers (2)

| Asset | Where |
|---|---|
| Line 5 | `assets/dividers/line-5.png`: between feed posts (`Divider` component). |
| Line 6 | `assets/dividers/line-6.png`: achievement detail, mail sections. |

## Screens added to make every button work

These screens are not in the mockups. Each one exists because a mockup button needs a destination. They reuse the same components and styling.

| Route | Purpose |
|---|---|
| Tab bar (mobile) | Apple-Music-style floating glass tab bar, icons only: Home, Explore, Ranking, Competition, Profile (your photo). The active tab sits on a soft capsule that glides between tabs; "New post" is its own glass circle beside the bar. Mailbox, tickets, saved and log out are in the Profile menu. Desktop keeps the labelled rail. It starts as a vertical sidebar on the left and can be moved anywhere: drag its grip (or long-press it). Dropped near the left or right edge it docks there and the page makes room for it; at the bottom it becomes the horizontal bar; anywhere else it floats where it was dropped. The spot is remembered (`useMovableDock`). |
| Featured cover flow (Competitions) | Not in the mockups; added on request. 3D cover flow of the first 7 competitions with the active poster's colours lighting the stage. |
| `/notifications` | Bell icon target. |
| `/saved` | Saved posts, competitions and headlines (bookmark icons). |
| `/tickets` | "View tickets" link: all your tickets and passes. |
| `/tickets/:code` | Where ticket and pass QR codes resolve. Validates the code (owner or admin). |
| `/participations/:id` | Participant pass. |
| `/admin` | Admin only: stats, headline publishing (max 6 live), users (role, verified, credits), prediction markets. |
| `/terms`, `/privacy` | Linked from the login legal line. |
| `*` | Not-found page. |

# Database schema

The source of truth is `backend/prisma/schema.prisma`. Migrations live in `backend/prisma/migrations/`.

The default database is SQLite (`backend/prisma/amerigam.db`). For PostgreSQL:

1. Set `provider = "postgresql"` in `schema.prisma`.
2. Point `DATABASE_URL` at your server.
3. Run `npx prisma migrate dev` once to create a Postgres migration.

Enum-like columns (`role`, `layout`, `type`, `pick`, `rarity`, `status`) are stored as strings and validated by zod. The allowed values live in `backend/src/constants/enums.ts`, which keeps the schema portable between SQLite and Postgres.

## Entity-relationship diagram

```mermaid
erDiagram
  User ||--o{ Headline : authors
  User ||--o{ Post : writes
  User ||--o{ Comment : writes
  User ||--o{ PostRespect : gives
  User ||--o{ CommentRespect : gives
  User ||--o{ Repost : reposts
  User ||--o{ SavedPost : saves
  User ||--o{ SavedHeadline : saves
  User ||--o{ SavedCompetition : saves
  User ||--o{ Follow : "follower / following"
  User ||--o{ Community : owns
  User ||--o{ CommunityMember : joins
  User ||--o{ Booking : books
  User ||--o{ Ticket : holds
  User ||--o{ Participation : enters
  User ||--o{ Prediction : predicts
  User ||--o{ ConversationParticipant : "takes part"
  User ||--o{ Message : sends
  User ||--o{ UserAchievement : earns
  User ||--o{ Memory : keeps
  User ||--o{ Notification : receives
  User ||--o{ SearchHistory : searches

  Headline ||--o{ SavedHeadline : ""
  Post ||--o{ Comment : has
  Post ||--o{ PostRespect : ""
  Post ||--o{ Repost : ""
  Post ||--o{ SavedPost : ""
  Comment ||--o{ Comment : replies
  Comment ||--o{ CommentRespect : ""
  Community ||--o{ CommunityMember : ""
  Community ||--o{ Comment : "board thread"
  Community ||--o{ Post : ""
  Competition ||--o{ Booking : ""
  Competition ||--o{ Ticket : ""
  Competition ||--o{ Participation : ""
  Competition ||--o{ SavedCompetition : ""
  Competition ||--o{ PredictionMarket : ""
  Booking ||--o{ Ticket : issues
  PredictionMarket ||--o{ Prediction : ""
  Conversation ||--o{ ConversationParticipant : ""
  Conversation ||--o{ Message : ""
  Achievement ||--o{ UserAchievement : ""
```

## Tables

| Model | Key columns | Constraints and notes |
|---|---|---|
| **User** | email, passwordHash?, googleId?, username, displayName, avatarUrl, heroUrl, bio, about, role (USER/ADMIN), verified, isSystem, credits, points, respectCount, termsAcceptedAt | `email`, `username`, `googleId` are unique. `passwordHash` is bcrypt and never serialised. `respectCount` is denormalised for ranking and updated in the same transaction as each Respect. `isSystem` marks the mailer account (excluded from ranking). |
| **Headline** | title, subtitle, imageUrl, mediaUrl?, linkUrl?, position, active, authorId | At most 6 with `active = true`, enforced in the controller. |
| SavedHeadline | userId, headlineId | Composite unique. |
| **Post** | authorId, content, imageUrl?, layout (FULL/SIDE), communityId? | |
| **Comment** | authorId, content, imageUrl?, postId?, communityId?, parentId? | Belongs to a post *or* a board. `parentId` creates a reply thread. |
| PostRespect / CommentRespect / Repost / SavedPost | userId + target id | Composite unique: one per user per target. |
| Follow | followerId, followingId | Composite unique. |
| **Community** | slug, name, description, topic, iconUrl?, featured, ownerId | `slug` unique. |
| CommunityMember | userId, communityId, role | Composite unique. |
| **Competition** | slug, title, category, tags (csv), posterUrl, gallery (JSON), description, startsAt, venue, address, lat/lng, prizeAP, ticketPriceCAP, participationFeeCAP, capacity | `slug` unique. |
| SavedCompetition | userId, competitionId | Composite unique. |
| **Booking** | code, userId, competitionId, persons, contactName, email, phone, unitPriceCAP, totalCAP | `code` unique. |
| **Ticket** | code, bookingId, userId, competitionId, holderName, gate, seat, ticketClass | `code` unique. It is what QR codes encode. |
| **Participation** | code, userId, competitionId, fullName, age, city, state, email, phone, type (SOLO/TEAM), teamName?, status | Unique (userId, competitionId). |
| **PredictionMarket** | title, sideA/B, logoA/B, competitionId?, closesAt, result? | |
| Prediction | userId, marketId, pick, stakeCAP, payoutCAP? | Unique (userId, marketId). |
| **Conversation** | subject, lastMessageAt | |
| ConversationParticipant | conversationId, userId, starred, deleted, lastReadAt | Per-user state: star, soft delete, read marker. |
| **Message** | conversationId, senderId, body, attachments (JSON), quickReplies (JSON) | Attachment kinds: `tickets`, `participation`, `post`. |
| Achievement | key, name, description, rarity (RARE/EASY), iconUrl | `key` unique. 8 seeded. |
| UserAchievement | userId, achievementId, earnedAt | Composite unique. |
| Memory | userId, title, note, imageUrl, isPrivate | |
| Notification | userId, actorId?, type, text, link, readAt? | |
| SearchHistory | userId, query, updatedAt | Unique (userId, query). |
| **Story** | authorId, imageUrl, caption?, createdAt, expiresAt | `expiresAt` = created + 24 h; expired stories are hidden by the API and pruned a day later. Indexed on `expiresAt` and (authorId, createdAt). |
| StoryView | storyId, viewerId, viewedAt | Composite primary key, so a viewer counts once. The author's own views are not recorded. |

## Integrity rules enforced in transactions

- **Respect.** The respect row and the author's `respectCount` change together. Deleting a post or comment first releases the Respect it earned (`services/respect.service.ts`).
- **Credits.** Debits use `updateMany({ where: { id, credits: { gte: total } } })`. A zero row count means insufficient funds (402), so concurrent bookings cannot overdraw.
- **Capacity.** Seats sold are counted inside the booking transaction.
- **Prediction payouts.** Resolution writes all payouts, points, badges and the market result in one transaction.

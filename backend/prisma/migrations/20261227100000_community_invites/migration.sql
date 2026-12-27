-- CreateTable
CREATE TABLE "CommunityInvite" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "communityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityInvite_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityInvite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CommunityInvite_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityInvite_communityId_userId_key" ON "CommunityInvite"("communityId", "userId");


-- Boards become invite-only. Invitations sent before this change only existed as notifications:
-- turn each one into a pending invitation, so the people invited can still join.
INSERT OR IGNORE INTO "CommunityInvite" ("id", "communityId", "userId", "invitedById", "createdAt")
SELECT lower(hex(randomblob(12))), c."id", n."userId", COALESCE(n."actorId", c."ownerId"), n."createdAt"
FROM "Notification" n
JOIN "Community" c ON n."link" = '/discussion/' || c."slug"
WHERE n."type" = 'INVITE'
  AND NOT EXISTS (SELECT 1 FROM "CommunityMember" m WHERE m."userId" = n."userId" AND m."communityId" = c."id");

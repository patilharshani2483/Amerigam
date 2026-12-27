-- AlterTable
ALTER TABLE "User" ADD COLUMN "isOrganization" BOOLEAN NOT NULL DEFAULT false;

-- Official event / brand accounts get the red verified badge
UPDATE "User" SET "isOrganization" = true WHERE "username" IN ('amerigam', 'amerigam.events', 'f1events', 'fifaevents');

-- Two roles from now on: owner and the service advisor (front_desk). Mechanics become advisors.
UPDATE "memberships" SET "role" = 'front_desk' WHERE "role" = 'mechanic';

-- Postgres cannot drop a value from an enum: swap the type for one without it.
ALTER TYPE "MembershipRole" RENAME TO "MembershipRole_old";
CREATE TYPE "MembershipRole" AS ENUM ('owner', 'front_desk');
ALTER TABLE "memberships" ALTER COLUMN "role" TYPE "MembershipRole" USING ("role"::text::"MembershipRole");
DROP TYPE "MembershipRole_old";

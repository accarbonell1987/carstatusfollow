-- Sign-in moves to the core-platform IAM: a shop is a tenant and a user is an IAM user.

-- AlterTable
ALTER TABLE "shops" ADD COLUMN "tenant_id" TEXT,
ALTER COLUMN "currency" SET DEFAULT 'PYG',
ALTER COLUMN "timezone" SET DEFAULT 'America/Asuncion';

-- AlterTable
ALTER TABLE "users" ADD COLUMN "iam_user_id" TEXT,
ALTER COLUMN "password_hash" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "shops_tenant_id_key" ON "shops"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_iam_user_id_key" ON "users"("iam_user_id");

-- DropIndex: the IAM keeps emails unique per tenant, so one address can be two people.
DROP INDEX "users_email_key";

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

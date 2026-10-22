-- AlterTable
ALTER TABLE "intake_drafts" ADD COLUMN     "confirmed" JSONB,
ADD COLUMN     "corrections" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "settled_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "intake_drafts_shop_id_used_at_idx" ON "intake_drafts"("shop_id", "used_at");


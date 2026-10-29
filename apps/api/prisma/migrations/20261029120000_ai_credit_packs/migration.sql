-- CreateTable
CREATE TABLE "ai_credit_packs" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_credit_packs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_credit_packs_shop_id_month_idx" ON "ai_credit_packs"("shop_id", "month");

-- AddForeignKey
ALTER TABLE "ai_credit_packs" ADD CONSTRAINT "ai_credit_packs_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

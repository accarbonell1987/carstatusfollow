-- CreateTable
CREATE TABLE "shop_ai_settings" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "encrypted_api_key" TEXT,
    "api_key_hint" TEXT,
    "instructions" TEXT,
    "vocabulary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_ai_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intake_drafts" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "created_by_id" TEXT,
    "text" TEXT NOT NULL,
    "photo_count" INTEGER NOT NULL DEFAULT 0,
    "proposal" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "input_tokens" INTEGER NOT NULL DEFAULT 0,
    "output_tokens" INTEGER NOT NULL DEFAULT 0,
    "cache_read_tokens" INTEGER NOT NULL DEFAULT 0,
    "service_order_id" TEXT,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intake_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shop_ai_settings_shop_id_key" ON "shop_ai_settings"("shop_id");

-- CreateIndex
CREATE UNIQUE INDEX "intake_drafts_service_order_id_key" ON "intake_drafts"("service_order_id");

-- CreateIndex
CREATE INDEX "intake_drafts_shop_id_created_at_idx" ON "intake_drafts"("shop_id", "created_at");

-- AddForeignKey
ALTER TABLE "shop_ai_settings" ADD CONSTRAINT "shop_ai_settings_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intake_drafts" ADD CONSTRAINT "intake_drafts_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intake_drafts" ADD CONSTRAINT "intake_drafts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intake_drafts" ADD CONSTRAINT "intake_drafts_service_order_id_fkey" FOREIGN KEY ("service_order_id") REFERENCES "service_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;


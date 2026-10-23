-- CreateTable
CREATE TABLE "service_order_log_notes" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "service_order_id" TEXT NOT NULL,
    "author_id" TEXT,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "edited_at" TIMESTAMP(3),

    CONSTRAINT "service_order_log_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "service_order_log_notes_service_order_id_created_at_idx" ON "service_order_log_notes"("service_order_id", "created_at");

-- AddForeignKey
ALTER TABLE "service_order_log_notes" ADD CONSTRAINT "service_order_log_notes_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_order_log_notes" ADD CONSTRAINT "service_order_log_notes_service_order_id_fkey" FOREIGN KEY ("service_order_id") REFERENCES "service_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_order_log_notes" ADD CONSTRAINT "service_order_log_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

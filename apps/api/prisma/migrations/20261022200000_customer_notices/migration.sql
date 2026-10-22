-- CreateEnum
CREATE TYPE "ServiceOrderNoticeTrigger" AS ENUM ('auto', 'manual');

-- AlterTable
ALTER TABLE "service_orders" ADD COLUMN     "notify_customer" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "shops" ADD COLUMN     "customer_notice_statuses" "ServiceOrderStatus"[] DEFAULT ARRAY['in_progress', 'waiting_parts', 'finished']::"ServiceOrderStatus"[],
ADD COLUMN     "customer_notices_by_default" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "service_order_notices" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "service_order_id" TEXT NOT NULL,
    "status" "ServiceOrderStatus" NOT NULL,
    "trigger" "ServiceOrderNoticeTrigger" NOT NULL,
    "recipient" TEXT NOT NULL,
    "sent_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_order_notices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "service_order_notices_service_order_id_created_at_idx" ON "service_order_notices"("service_order_id", "created_at");

-- AddForeignKey
ALTER TABLE "service_order_notices" ADD CONSTRAINT "service_order_notices_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_order_notices" ADD CONSTRAINT "service_order_notices_service_order_id_fkey" FOREIGN KEY ("service_order_id") REFERENCES "service_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_order_notices" ADD CONSTRAINT "service_order_notices_sent_by_id_fkey" FOREIGN KEY ("sent_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


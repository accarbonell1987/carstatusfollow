-- CreateEnum
CREATE TYPE "FuelLevel" AS ENUM ('empty', 'quarter', 'half', 'three_quarters', 'full');

-- CreateEnum
CREATE TYPE "IntakeSource" AS ENUM ('manual', 'ai');

-- CreateTable
CREATE TABLE "service_order_intakes" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "service_order_id" TEXT NOT NULL,
    "fuel_level" "FuelLevel",
    "prior_damage" TEXT,
    "belongings" TEXT,
    "warning_lights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "observations" TEXT,
    "transcript" TEXT,
    "source" "IntakeSource" NOT NULL DEFAULT 'manual',
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_order_intakes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "service_order_intakes_service_order_id_key" ON "service_order_intakes"("service_order_id");

-- CreateIndex
CREATE INDEX "service_order_intakes_shop_id_idx" ON "service_order_intakes"("shop_id");

-- AddForeignKey
ALTER TABLE "service_order_intakes" ADD CONSTRAINT "service_order_intakes_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_order_intakes" ADD CONSTRAINT "service_order_intakes_service_order_id_fkey" FOREIGN KEY ("service_order_id") REFERENCES "service_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_order_intakes" ADD CONSTRAINT "service_order_intakes_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


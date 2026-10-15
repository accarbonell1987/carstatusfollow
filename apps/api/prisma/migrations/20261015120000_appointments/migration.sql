-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('requested', 'confirmed', 'declined', 'cancelled');

-- CreateEnum
CREATE TYPE "AppointmentSlot" AS ENUM ('morning', 'afternoon');

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "service_type_id" TEXT,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'requested',
    "reason" TEXT,
    "preferred_date" DATE NOT NULL,
    "preferred_slot" "AppointmentSlot" NOT NULL,
    "scheduled_at" TIMESTAMP(3),
    "shop_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "appointments_shop_id_status_preferred_date_idx" ON "appointments"("shop_id", "status", "preferred_date");

-- CreateIndex
CREATE INDEX "appointments_shop_id_status_scheduled_at_idx" ON "appointments"("shop_id", "status", "scheduled_at");

-- CreateIndex
CREATE INDEX "appointments_customer_id_created_at_idx" ON "appointments"("customer_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_service_type_id_fkey" FOREIGN KEY ("service_type_id") REFERENCES "service_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- AlterTable
ALTER TABLE "shops" ADD COLUMN     "repair_job_counter" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "repair_jobs" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "estimated_end_date" DATE,
    "are_costs_visible" BOOLEAN NOT NULL DEFAULT true,
    "hold_reason" TEXT,
    "cancelled_at" TIMESTAMP(3),
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repair_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repair_stages" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "repair_job_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "customer_note" TEXT,
    "is_external" BOOLEAN NOT NULL DEFAULT false,
    "estimated_amount" DECIMAL(12,2),
    "estimated_end_date" DATE,
    "is_skipped" BOOLEAN NOT NULL DEFAULT false,
    "service_order_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repair_stages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "repair_jobs_shop_id_vehicle_id_idx" ON "repair_jobs"("shop_id", "vehicle_id");

-- CreateIndex
CREATE UNIQUE INDEX "repair_jobs_shop_id_number_key" ON "repair_jobs"("shop_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "repair_stages_service_order_id_key" ON "repair_stages"("service_order_id");

-- CreateIndex
CREATE INDEX "repair_stages_repair_job_id_position_idx" ON "repair_stages"("repair_job_id", "position");

-- AddForeignKey
ALTER TABLE "repair_jobs" ADD CONSTRAINT "repair_jobs_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_jobs" ADD CONSTRAINT "repair_jobs_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_jobs" ADD CONSTRAINT "repair_jobs_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_stages" ADD CONSTRAINT "repair_stages_repair_job_id_fkey" FOREIGN KEY ("repair_job_id") REFERENCES "repair_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_stages" ADD CONSTRAINT "repair_stages_service_order_id_fkey" FOREIGN KEY ("service_order_id") REFERENCES "service_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;


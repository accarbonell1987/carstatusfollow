-- AlterTable
ALTER TABLE "shops" ADD COLUMN     "reminder_days_window" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "reminder_distance_window" INTEGER NOT NULL DEFAULT 500;

-- CreateTable
CREATE TABLE "maintenance_rules" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "service_type_id" TEXT NOT NULL,
    "vehicle_type" "VehicleType",
    "every_distance" INTEGER,
    "every_months" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_dues" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "service_type_id" TEXT NOT NULL,
    "rule_id" TEXT,
    "last_done_at" TIMESTAMP(3) NOT NULL,
    "last_done_odometer" INTEGER,
    "due_odometer" INTEGER,
    "due_date" DATE,
    "snoozed_until" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_dues_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "maintenance_rules_shop_id_service_type_id_idx" ON "maintenance_rules"("shop_id", "service_type_id");

-- CreateIndex
CREATE INDEX "maintenance_dues_shop_id_due_date_idx" ON "maintenance_dues"("shop_id", "due_date");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_dues_vehicle_id_service_type_id_key" ON "maintenance_dues"("vehicle_id", "service_type_id");

-- AddForeignKey
ALTER TABLE "maintenance_rules" ADD CONSTRAINT "maintenance_rules_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_rules" ADD CONSTRAINT "maintenance_rules_service_type_id_fkey" FOREIGN KEY ("service_type_id") REFERENCES "service_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_dues" ADD CONSTRAINT "maintenance_dues_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_dues" ADD CONSTRAINT "maintenance_dues_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_dues" ADD CONSTRAINT "maintenance_dues_service_type_id_fkey" FOREIGN KEY ("service_type_id") REFERENCES "service_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_dues" ADD CONSTRAINT "maintenance_dues_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "maintenance_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

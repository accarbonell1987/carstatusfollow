-- AlterTable
ALTER TABLE "maintenance_dues" ALTER COLUMN "last_done_at" DROP NOT NULL;

-- AlterTable
ALTER TABLE "maintenance_rules" ADD COLUMN     "vehicle_id" TEXT;

-- CreateIndex
CREATE INDEX "maintenance_rules_shop_id_vehicle_id_idx" ON "maintenance_rules"("shop_id", "vehicle_id");

-- AddForeignKey
ALTER TABLE "maintenance_rules" ADD CONSTRAINT "maintenance_rules_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

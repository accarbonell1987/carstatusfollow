-- AlterTable
ALTER TABLE "service_order_intakes" ADD COLUMN     "damage_zones" JSONB NOT NULL DEFAULT '[]';

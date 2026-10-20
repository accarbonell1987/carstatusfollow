-- CreateEnum
CREATE TYPE "UsageActor" AS ENUM ('staff', 'customer');

-- CreateTable
CREATE TABLE "activity_days" (
    "shop_id" TEXT NOT NULL,
    "actor_kind" "UsageActor" NOT NULL,
    "actor_id" TEXT NOT NULL,
    "day" DATE NOT NULL,

    CONSTRAINT "activity_days_pkey" PRIMARY KEY ("shop_id","actor_kind","actor_id","day")
);

-- CreateTable
CREATE TABLE "usage_events" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "actor_kind" "UsageActor" NOT NULL,
    "actor_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "source" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usage_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "activity_days_day_idx" ON "activity_days"("day");

-- CreateIndex
CREATE INDEX "usage_events_shop_id_name_created_at_idx" ON "usage_events"("shop_id", "name", "created_at");

-- AddForeignKey
ALTER TABLE "activity_days" ADD CONSTRAINT "activity_days_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usage_events" ADD CONSTRAINT "usage_events_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;


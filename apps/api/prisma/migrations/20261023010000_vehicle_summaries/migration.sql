-- AlterTable
ALTER TABLE "shop_ai_settings" ADD COLUMN     "encrypted_speech_key" TEXT,
ADD COLUMN     "speech_key_hint" TEXT,
ADD COLUMN     "speech_provider" TEXT NOT NULL DEFAULT 'browser',
ADD COLUMN     "speech_voice" TEXT;

-- CreateTable
CREATE TABLE "vehicle_summaries" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "vehicle_id" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "alerts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "model" TEXT NOT NULL,
    "input_tokens" INTEGER NOT NULL DEFAULT 0,
    "output_tokens" INTEGER NOT NULL DEFAULT 0,
    "audio_key" TEXT,
    "audio_content_type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicle_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_summaries_vehicle_id_key" ON "vehicle_summaries"("vehicle_id");

-- CreateIndex
CREATE INDEX "vehicle_summaries_shop_id_idx" ON "vehicle_summaries"("shop_id");

-- AddForeignKey
ALTER TABLE "vehicle_summaries" ADD CONSTRAINT "vehicle_summaries_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_summaries" ADD CONSTRAINT "vehicle_summaries_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

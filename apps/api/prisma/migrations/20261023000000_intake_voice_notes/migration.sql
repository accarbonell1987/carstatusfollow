-- AlterTable
ALTER TABLE "intake_drafts" ADD COLUMN     "audio_content_type" TEXT,
ADD COLUMN     "audio_key" TEXT,
ADD COLUMN     "transcript" TEXT;

-- AlterTable
ALTER TABLE "shop_ai_settings" ADD COLUMN     "encrypted_transcription_key" TEXT,
ADD COLUMN     "transcription_key_hint" TEXT,
ADD COLUMN     "transcription_model" TEXT,
ADD COLUMN     "transcription_provider" TEXT NOT NULL DEFAULT 'browser';

-- CreateIndex
CREATE INDEX "intake_drafts_created_at_idx" ON "intake_drafts"("created_at");

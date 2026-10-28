-- AlterTable
ALTER TABLE "shop_ai_settings" ADD COLUMN     "deepseek_key_hint" TEXT,
ADD COLUMN     "encrypted_deepseek_key" TEXT,
ADD COLUMN     "reception_model" TEXT,
ADD COLUMN     "reception_provider" TEXT NOT NULL DEFAULT 'claude',
ADD COLUMN     "summary_model" TEXT,
ADD COLUMN     "summary_provider" TEXT NOT NULL DEFAULT 'claude';

-- CreateTable
CREATE TABLE "platform_ai_models" (
    "id" TEXT NOT NULL,
    "reception_model" TEXT,
    "summary_model" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_ai_models_pkey" PRIMARY KEY ("id")
);

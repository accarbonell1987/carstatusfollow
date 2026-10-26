-- CreateTable
CREATE TABLE "dictation_runs" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "created_by_id" TEXT,
    "profile" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "input_tokens" INTEGER NOT NULL DEFAULT 0,
    "output_tokens" INTEGER NOT NULL DEFAULT 0,
    "cache_read_tokens" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dictation_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dictation_runs_shop_id_created_at_idx" ON "dictation_runs"("shop_id", "created_at");

-- AddForeignKey
ALTER TABLE "dictation_runs" ADD CONSTRAINT "dictation_runs_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dictation_runs" ADD CONSTRAINT "dictation_runs_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "part_price_changes" (
    "shop_id" TEXT NOT NULL,
    "preview_token" TEXT NOT NULL,
    "changed" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "part_price_changes_pkey" PRIMARY KEY ("shop_id","preview_token")
);

-- AddForeignKey
ALTER TABLE "part_price_changes" ADD CONSTRAINT "part_price_changes_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

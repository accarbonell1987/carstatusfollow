-- CreateTable
CREATE TABLE "repair_templates" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "summary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repair_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repair_template_stages" (
    "id" TEXT NOT NULL,
    "shop_id" TEXT NOT NULL,
    "repair_template_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "customer_note" TEXT,
    "is_external" BOOLEAN NOT NULL DEFAULT false,
    "estimated_amount" DECIMAL(12,2),

    CONSTRAINT "repair_template_stages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "repair_templates_shop_id_name_key" ON "repair_templates"("shop_id", "name");

-- CreateIndex
CREATE INDEX "repair_template_stages_repair_template_id_position_idx" ON "repair_template_stages"("repair_template_id", "position");

-- AddForeignKey
ALTER TABLE "repair_templates" ADD CONSTRAINT "repair_templates_shop_id_fkey" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_template_stages" ADD CONSTRAINT "repair_template_stages_repair_template_id_fkey" FOREIGN KEY ("repair_template_id") REFERENCES "repair_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- CreateTable
CREATE TABLE "nomenclators" (
    "id" TEXT NOT NULL,
    "group" VARCHAR(3) NOT NULL,
    "value" VARCHAR(3) NOT NULL,
    "code" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nomenclators_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "nomenclators_group_value_key" ON "nomenclators"("group", "value");

-- CreateIndex
CREATE UNIQUE INDEX "nomenclators_group_code_key" ON "nomenclators"("group", "code");

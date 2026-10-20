-- A vehicle's cover photo, shown in the portal and next to its orders and repairs, and the
-- small copy those lists load instead of the full photo.

-- AlterTable
ALTER TABLE "vehicle_photos" ADD COLUMN "is_cover" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "thumbnail_key" TEXT;

ALTER TYPE "DrinkStatus" ADD VALUE 'ARCHIVED';

CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

ALTER TABLE "User"
ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'USER';

CREATE INDEX "Drink_status_name_idx" ON "Drink"("status", "name");

CREATE INDEX "Drink_categoryId_status_idx" ON "Drink"("categoryId", "status");

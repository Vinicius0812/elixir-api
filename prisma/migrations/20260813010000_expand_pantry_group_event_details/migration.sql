ALTER TABLE "PantryGroup"
ADD COLUMN "eventAt" TIMESTAMP(3),
ADD COLUMN "location" TEXT,
ADD COLUMN "description" TEXT,
ADD COLUMN "expectedGuests" INTEGER;

ALTER TABLE "PantryGroup"
ADD CONSTRAINT "PantryGroup_expectedGuests_check"
CHECK ("expectedGuests" IS NULL OR ("expectedGuests" >= 2 AND "expectedGuests" <= 200));

CREATE INDEX "PantryGroup_eventAt_idx" ON "PantryGroup"("eventAt");

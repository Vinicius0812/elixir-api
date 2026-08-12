CREATE TABLE "PreparationSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "drinkId" TEXT NOT NULL,
    "rating" INTEGER,
    "notes" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "PreparationSession_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PreparationSession_userId_startedAt_idx" ON "PreparationSession"("userId", "startedAt");
CREATE INDEX "PreparationSession_drinkId_completedAt_idx" ON "PreparationSession"("drinkId", "completedAt");

ALTER TABLE "PreparationSession" ADD CONSTRAINT "PreparationSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PreparationSession" ADD CONSTRAINT "PreparationSession_drinkId_fkey" FOREIGN KEY ("drinkId") REFERENCES "Drink"("id") ON DELETE CASCADE ON UPDATE CASCADE;

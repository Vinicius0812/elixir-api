CREATE TYPE "IngredientRole" AS ENUM ('ESSENTIAL', 'OPTIONAL', 'GARNISH');

ALTER TABLE "Ingredient" ADD COLUMN "slug" TEXT;
UPDATE "Ingredient" SET "slug" = "id";
ALTER TABLE "Ingredient" ALTER COLUMN "slug" SET NOT NULL;

ALTER TABLE "DrinkIngredient"
ADD COLUMN "role" "IngredientRole" NOT NULL DEFAULT 'ESSENTIAL';

CREATE TABLE "IngredientAlias" (
    "id" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IngredientAlias_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IngredientSubstitution" (
    "id" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "substituteIngredientId" TEXT NOT NULL,
    "compatibilityPercent" INTEGER NOT NULL DEFAULT 80,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "IngredientSubstitution_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Ingredient_slug_key" ON "Ingredient"("slug");
CREATE UNIQUE INDEX "IngredientAlias_normalizedName_key" ON "IngredientAlias"("normalizedName");
CREATE INDEX "IngredientAlias_ingredientId_idx" ON "IngredientAlias"("ingredientId");
CREATE UNIQUE INDEX "IngredientSubstitution_ingredientId_substituteIngredientId_key"
ON "IngredientSubstitution"("ingredientId", "substituteIngredientId");
CREATE INDEX "IngredientSubstitution_substituteIngredientId_idx"
ON "IngredientSubstitution"("substituteIngredientId");

ALTER TABLE "IngredientAlias"
ADD CONSTRAINT "IngredientAlias_ingredientId_fkey"
FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "IngredientSubstitution"
ADD CONSTRAINT "IngredientSubstitution_ingredientId_fkey"
FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "IngredientSubstitution"
ADD CONSTRAINT "IngredientSubstitution_substituteIngredientId_fkey"
FOREIGN KEY ("substituteIngredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

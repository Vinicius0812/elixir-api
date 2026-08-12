import { DrinkStatus, IngredientRole } from '@prisma/client';

export function serializeDrink(drink: {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  instructions: string;
  imageUrl: string | null;
  isAlcoholic: boolean;
  status: DrinkStatus;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  ingredients: Array<{
    amount: { toString(): string } | null;
    unit: string | null;
    sortOrder: number;
    role: IngredientRole;
    ingredient: {
      id: string;
      name: string;
    };
  }>;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: drink.id,
    name: drink.name,
    slug: drink.slug,
    description: drink.description,
    instructions: drink.instructions,
    imageUrl: drink.imageUrl,
    isAlcoholic: drink.isAlcoholic,
    status: drink.status,
    category: {
      id: drink.category.id,
      name: drink.category.name,
      slug: drink.category.slug,
    },
    ingredients: drink.ingredients.map((item) => ({
      id: item.ingredient.id,
      name: item.ingredient.name,
      amount: item.amount ? item.amount.toString() : null,
      unit: item.unit,
      sortOrder: item.sortOrder,
      role: item.role,
    })),
    createdAt: drink.createdAt,
    updatedAt: drink.updatedAt,
  };
}

import { DrinkStatus, IngredientRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendationsService } from './recommendations.service';

const publishedDrink = {
  id: 'drink-1',
  name: 'Gin Sour',
  slug: 'gin-sour',
  description: null,
  instructions: 'Misture os ingredientes e sirva com gelo.',
  imageUrl: null,
  isAlcoholic: true,
  status: DrinkStatus.PUBLISHED,
  categoryId: 'category-1',
  category: {
    id: 'category-1',
    name: 'Clássicos',
    slug: 'classicos',
  },
  ingredients: [
    {
      amount: { toString: () => '50' },
      unit: 'ml',
      sortOrder: 0,
      role: IngredientRole.ESSENTIAL,
      ingredient: { id: 'gin', name: 'Gin', substitutions: [] },
    },
    {
      amount: { toString: () => '10' },
      unit: 'g',
      sortOrder: 1,
      role: IngredientRole.ESSENTIAL,
      ingredient: { id: 'sugar', name: 'Açúcar', substitutions: [] },
    },
  ],
  createdAt: new Date('2026-08-10T00:00:00.000Z'),
  updatedAt: new Date('2026-08-10T00:00:00.000Z'),
};

describe('RecommendationsService', () => {
  const prisma = {
    ingredient: {
      findMany: jest.fn(),
    },
    drink: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  let service: RecommendationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((operations: unknown[]) =>
      Promise.all(operations),
    );
    service = new RecommendationsService(prisma as unknown as PrismaService);
  });

  it('lists only ingredients connected to published drinks', async () => {
    prisma.ingredient.findMany.mockResolvedValue([{ id: 'gin', name: 'Gin' }]);

    await expect(service.listIngredients()).resolves.toEqual({
      items: [{ id: 'gin', name: 'Gin' }],
    });
    expect(prisma.ingredient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          drinks: {
            some: {
              drink: { status: DrinkStatus.PUBLISHED },
            },
          },
        },
      }),
    );
  });

  it('deduplicates selections and reports unknown ingredient ids', async () => {
    prisma.ingredient.findMany.mockResolvedValue([{ id: 'gin' }]);
    prisma.drink.findMany.mockResolvedValue([publishedDrink]);

    const result = await service.recommend({
      ingredientIds: ['gin', 'gin', 'removed-ingredient'],
    });

    expect(result.items[0].match).toMatchObject({
      coveragePercent: 100,
      isComplete: true,
    });
    expect(result.meta).toMatchObject({
      selectedCount: 1,
      ignoredIngredientIds: ['removed-ingredient'],
      thresholdPercent: 60,
      rankingVersion: 2,
    });
    expect(prisma.drink.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: DrinkStatus.PUBLISHED },
      }),
    );
  });
});

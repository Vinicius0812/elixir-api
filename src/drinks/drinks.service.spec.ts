import { NotFoundException } from '@nestjs/common';
import { DrinkStatus, IngredientRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DrinksService } from './drinks.service';

const publishedDrink = {
  id: 'drink-1',
  name: 'Margarita',
  slug: 'margarita',
  description: 'Clássico cítrico',
  instructions: 'Misture todos os ingredientes e sirva com gelo.',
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
      ingredient: {
        id: 'ingredient-1',
        name: 'Tequila',
      },
    },
  ],
  createdAt: new Date('2026-08-10T00:00:00.000Z'),
  updatedAt: new Date('2026-08-10T00:00:00.000Z'),
};

describe('DrinksService', () => {
  const transaction = {
    category: {
      findUnique: jest.fn(),
    },
    drink: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    drinkIngredient: {
      deleteMany: jest.fn(),
      create: jest.fn(),
    },
    ingredient: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  const prisma = {
    drink: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  let service: DrinksService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      async (input: unknown[] | ((client: typeof transaction) => unknown)) => {
        if (typeof input === 'function') {
          return input(transaction);
        }

        return Promise.all(input);
      },
    );
    service = new DrinksService(prisma as unknown as PrismaService);
  });

  it('returns a paginated public catalog with published drinks only', async () => {
    prisma.drink.count.mockResolvedValue(1);
    prisma.drink.findMany.mockResolvedValue([publishedDrink]);

    const result = await service.findAll({ page: 1, limit: 20 });

    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    expect(result.items[0]).toMatchObject({
      id: 'drink-1',
      status: DrinkStatus.PUBLISHED,
    });
    expect(prisma.drink.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: DrinkStatus.PUBLISHED,
        },
      }),
    );
  });

  it('returns a published drink by slug', async () => {
    prisma.drink.findFirst.mockResolvedValue(publishedDrink);

    const result = await service.findBySlug('margarita');

    expect(result.slug).toBe('margarita');
    expect(prisma.drink.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          slug: 'margarita',
          status: DrinkStatus.PUBLISHED,
        },
      }),
    );
  });

  it('rejects an unavailable public slug', async () => {
    prisma.drink.findFirst.mockResolvedValue(null);

    await expect(service.findBySlug('rascunho')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('creates a draft drink and its ingredients in one transaction', async () => {
    transaction.category.findUnique.mockResolvedValue({ id: 'category-1' });
    transaction.drink.create.mockResolvedValue({ id: 'drink-1' });
    transaction.ingredient.findFirst.mockResolvedValue({
      id: 'ingredient-1',
    });
    transaction.drinkIngredient.deleteMany.mockResolvedValue({ count: 0 });
    transaction.drinkIngredient.create.mockResolvedValue({ id: 'relation-1' });
    transaction.drink.findUnique.mockResolvedValue({
      ...publishedDrink,
      status: DrinkStatus.DRAFT,
    });

    const result = await service.create({
      name: 'Margarita',
      instructions: 'Misture todos os ingredientes e sirva com gelo.',
      isAlcoholic: true,
      categoryId: 'category-1',
      ingredients: [
        {
          name: 'Tequila',
          amount: '50',
          unit: 'ml',
        },
      ],
    });

    expect(result.status).toBe(DrinkStatus.DRAFT);
    expect(transaction.drink.create).toHaveBeenCalledWith({
      data: {
        name: 'Margarita',
        slug: 'margarita',
        description: null,
        instructions: 'Misture todos os ingredientes e sirva com gelo.',
        imageUrl: null,
        isAlcoholic: true,
        status: DrinkStatus.DRAFT,
        categoryId: 'category-1',
      },
    });
    expect(transaction.drinkIngredient.create).toHaveBeenCalledWith({
      data: {
        drinkId: 'drink-1',
        ingredientId: 'ingredient-1',
        amount: '50',
        unit: 'ml',
        sortOrder: 0,
        role: IngredientRole.ESSENTIAL,
      },
    });
  });

  it('archives a drink without deleting it', async () => {
    prisma.drink.update.mockResolvedValue({
      ...publishedDrink,
      status: DrinkStatus.ARCHIVED,
    });

    const result = await service.archive('drink-1');

    expect(result.status).toBe(DrinkStatus.ARCHIVED);
    expect(prisma.drink.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'drink-1' },
        data: { status: DrinkStatus.ARCHIVED },
      }),
    );
  });
});

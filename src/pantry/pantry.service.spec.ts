import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendationsService } from '../recommendations/recommendations.service';
import { PantryService } from './pantry.service';

describe('PantryService', () => {
  const transaction = {
    userIngredient: {
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
    pantryGroup: { create: jest.fn() },
    pantryGroupMember: { create: jest.fn() },
  };
  const prisma = {
    ingredient: { findMany: jest.fn(), count: jest.fn() },
    userIngredient: { findMany: jest.fn() },
    shoppingListItem: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    pantryGroup: { findUnique: jest.fn() },
    pantryGroupMember: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const recommendations = { recommend: jest.fn() };
  let service: PantryService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (client: typeof transaction) => unknown) =>
        callback(transaction),
    );
    service = new PantryService(
      prisma as unknown as PrismaService,
      recommendations as unknown as RecommendationsService,
    );
  });

  it('replaces a pantry with unique, validated ingredient ids', async () => {
    prisma.ingredient.findMany.mockResolvedValue([{ id: 'gin' }]);
    prisma.userIngredient.findMany.mockResolvedValue([
      { ingredient: { id: 'gin', name: 'Gin' } },
    ]);

    await expect(
      service.replacePantry('user-1', ['gin', 'gin']),
    ).resolves.toEqual({ items: [{ id: 'gin', name: 'Gin' }] });
    expect(transaction.userIngredient.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });
    expect(transaction.userIngredient.createMany).toHaveBeenCalledWith({
      data: [{ userId: 'user-1', ingredientId: 'gin' }],
      skipDuplicates: true,
    });
  });

  it('rejects unknown pantry ingredients', async () => {
    prisma.ingredient.findMany.mockResolvedValue([]);

    await expect(
      service.replacePantry('user-1', ['removed']),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('clears every shopping-list item owned by the user', async () => {
    prisma.shoppingListItem.deleteMany.mockResolvedValue({ count: 4 });

    await expect(service.clearShoppingList('user-1')).resolves.toEqual({
      success: true,
      removedCount: 4,
    });
    expect(prisma.shoppingListItem.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });
  });

  it('uses the union of member pantries for group recommendations', async () => {
    prisma.pantryGroupMember.findUnique.mockResolvedValue({
      group: { id: 'group-1', name: 'Festa' },
    });
    prisma.userIngredient.findMany.mockResolvedValue([
      { ingredientId: 'gin' },
      { ingredientId: 'tonic' },
    ]);
    prisma.pantryGroupMember.count.mockResolvedValue(3);
    recommendations.recommend.mockResolvedValue({
      items: [{ drink: { id: 'gin-tonic' } }],
      nearMatches: [],
      meta: { rankingVersion: 2 },
    });

    const result = await service.recommendForGroup('user-1', 'group-1');

    expect(recommendations.recommend).toHaveBeenCalledWith({
      ingredientIds: ['gin', 'tonic'],
    });
    expect(result.meta).toMatchObject({
      groupId: 'group-1',
      groupName: 'Festa',
      memberCount: 3,
      sharedIngredientCount: 2,
    });
  });
});

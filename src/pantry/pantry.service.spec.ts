import { BadRequestException } from '@nestjs/common';
import { PantryGroupRole } from '@prisma/client';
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

  it('creates an event group and adds its owner as the first member', async () => {
    prisma.pantryGroup.findUnique.mockResolvedValue(null);
    transaction.pantryGroup.create.mockResolvedValue({
      id: 'group-1',
      name: 'Aniversário',
      inviteCode: 'A1B2C3D4',
      eventAt: new Date('2099-08-20T22:00:00.000Z'),
      location: 'Salão principal',
      description: 'Levar gelo',
      expectedGuests: 24,
      ownerId: 'user-1',
    });

    const result = await service.createGroup('user-1', {
      name: 'Aniversário',
      eventAt: '2099-08-20T22:00:00.000Z',
      location: 'Salão principal',
      description: 'Levar gelo',
      expectedGuests: 24,
    });

    const [createInput] = transaction.pantryGroup.create.mock.calls[0] as [
      {
        data: {
          name: string;
          eventAt: Date;
          location?: string;
          description?: string;
          expectedGuests?: number;
          ownerId: string;
        };
      },
    ];
    expect(createInput.data.name).toBe('Aniversário');
    expect(createInput.data.eventAt).toEqual(
      new Date('2099-08-20T22:00:00.000Z'),
    );
    expect(createInput.data.location).toBe('Salão principal');
    expect(createInput.data.description).toBe('Levar gelo');
    expect(createInput.data.expectedGuests).toBe(24);
    expect(createInput.data.ownerId).toBe('user-1');
    expect(transaction.pantryGroupMember.create).toHaveBeenCalledWith({
      data: {
        groupId: 'group-1',
        userId: 'user-1',
        role: PantryGroupRole.OWNER,
      },
    });
    expect(result).toMatchObject({
      id: 'group-1',
      role: PantryGroupRole.OWNER,
      memberCount: 1,
    });
  });

  it('creates a group using only its name', async () => {
    prisma.pantryGroup.findUnique.mockResolvedValue(null);
    transaction.pantryGroup.create.mockResolvedValue({
      id: 'group-2',
      name: 'Noite dos amigos',
      inviteCode: 'D4C3B2A1',
      eventAt: null,
      location: null,
      description: null,
      expectedGuests: null,
      ownerId: 'user-1',
    });

    await service.createGroup('user-1', { name: 'Noite dos amigos' });

    const [createInput] = transaction.pantryGroup.create.mock.calls[0] as [
      {
        data: {
          name: string;
          inviteCode: string;
          eventAt?: Date;
          location?: string;
          description?: string;
          expectedGuests?: number;
          ownerId: string;
        };
      },
    ];
    expect(createInput.data).toMatchObject({
      name: 'Noite dos amigos',
      ownerId: 'user-1',
    });
    expect(createInput.data.inviteCode).toMatch(/^[A-F0-9]{8}$/);
    expect(createInput.data.eventAt).toBeUndefined();
    expect(createInput.data.location).toBeUndefined();
    expect(createInput.data.description).toBeUndefined();
    expect(createInput.data.expectedGuests).toBeUndefined();
  });

  it('rejects a group event scheduled in the past', async () => {
    await expect(
      service.createGroup('user-1', {
        name: 'Evento antigo',
        eventAt: '2020-01-01T12:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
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

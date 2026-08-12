import { NotFoundException } from '@nestjs/common';
import { DrinkStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PreparationsService } from './preparations.service';

describe('PreparationsService', () => {
  const prisma = {
    drink: { findFirst: jest.fn() },
    preparationSession: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  let service: PreparationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((operations: unknown[]) =>
      Promise.all(operations),
    );
    service = new PreparationsService(prisma as unknown as PrismaService);
  });

  it('starts a session only for a published drink', async () => {
    prisma.drink.findFirst.mockResolvedValue({ id: 'drink-1' });
    prisma.preparationSession.create.mockResolvedValue({ id: 'session-1' });

    await expect(service.start('user-1', 'drink-1')).resolves.toEqual({
      id: 'session-1',
    });
    expect(prisma.drink.findFirst).toHaveBeenCalledWith({
      where: { id: 'drink-1', status: DrinkStatus.PUBLISHED },
      select: { id: true },
    });
  });

  it('rejects completion of another user preparation', async () => {
    prisma.preparationSession.findFirst.mockResolvedValue(null);

    await expect(
      service.complete('user-1', 'foreign-session', { rating: 5 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns only completed history with pagination metadata', async () => {
    prisma.preparationSession.count.mockResolvedValue(1);
    prisma.preparationSession.findMany.mockResolvedValue([
      { id: 'session-1', completedAt: new Date() },
    ]);

    const result = await service.history('user-1', { page: 1, limit: 20 });

    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
      totalPages: 1,
    });
    expect(prisma.preparationSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1', completedAt: { not: null } },
      }),
    );
  });
});

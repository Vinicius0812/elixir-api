import { Injectable, NotFoundException } from '@nestjs/common';
import { DrinkStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CompletePreparationDto } from './dto/complete-preparation.dto';
import { ListPreparationsQueryDto } from './dto/list-preparations-query.dto';

@Injectable()
export class PreparationsService {
  constructor(private readonly prisma: PrismaService) {}

  async start(userId: string, drinkId: string) {
    const drink = await this.prisma.drink.findFirst({
      where: { id: drinkId, status: DrinkStatus.PUBLISHED },
      select: { id: true },
    });
    if (!drink) {
      throw new NotFoundException('Drink não encontrado');
    }

    return this.prisma.preparationSession.create({
      data: { userId, drinkId },
    });
  }

  async complete(
    userId: string,
    sessionId: string,
    dto: CompletePreparationDto,
  ) {
    const session = await this.prisma.preparationSession.findFirst({
      where: { id: sessionId, userId },
      select: { id: true },
    });
    if (!session) {
      throw new NotFoundException('Preparo não encontrado');
    }

    return this.prisma.preparationSession.update({
      where: { id: sessionId },
      data: {
        completedAt: new Date(),
        rating: dto.rating ?? null,
        notes: dto.notes ?? null,
      },
      include: {
        drink: {
          select: { id: true, name: true, slug: true, imageUrl: true },
        },
      },
    });
  }

  async history(userId: string, query: ListPreparationsQueryDto) {
    const where = { userId, completedAt: { not: null } };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.preparationSession.count({ where }),
      this.prisma.preparationSession.findMany({
        where,
        include: {
          drink: {
            select: { id: true, name: true, slug: true, imageUrl: true },
          },
        },
        orderBy: { completedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }
}

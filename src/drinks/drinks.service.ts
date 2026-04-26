import { Injectable } from '@nestjs/common';
import { DrinkStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { serializeDrink } from './drink-presenter';

@Injectable()
export class DrinksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const drinks = await this.prisma.drink.findMany({
      where: {
        status: DrinkStatus.PUBLISHED,
      },
      include: {
        category: true,
        ingredients: {
          include: {
            ingredient: true,
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return drinks.map(serializeDrink);
  }
}

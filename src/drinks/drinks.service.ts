import { Injectable } from '@nestjs/common';
import { DrinkStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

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

    return drinks.map((drink) => ({
      id: drink.id,
      name: drink.name,
      slug: drink.slug,
      description: drink.description,
      instructions: drink.instructions,
      imageUrl: drink.imageUrl,
      isAlcoholic: drink.isAlcoholic,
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
      })),
      createdAt: drink.createdAt,
      updatedAt: drink.updatedAt,
    }));
  }
}

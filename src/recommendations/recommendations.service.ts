import { Injectable } from '@nestjs/common';
import { DrinkStatus } from '@prisma/client';
import { serializeDrink } from '../drinks/drink-presenter';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendDrinksDto } from './dto/recommend-drinks.dto';
import {
  ASSUMED_BASIC_INGREDIENTS,
  RECOMMENDATION_THRESHOLD_PERCENT,
  rankRecommendations,
} from './recommendation-rules';

const recommendationDrinkInclude = {
  category: true,
  ingredients: {
    include: {
      ingredient: {
        include: {
          substitutions: {
            include: {
              substituteIngredient: true,
            },
          },
        },
      },
    },
    orderBy: {
      sortOrder: 'asc' as const,
    },
  },
};

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listIngredients() {
    const ingredients = await this.prisma.ingredient.findMany({
      where: {
        drinks: {
          some: {
            drink: {
              status: DrinkStatus.PUBLISHED,
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        aliases: {
          select: {
            name: true,
          },
          orderBy: {
            name: 'asc',
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return { items: ingredients };
  }

  async recommend(recommendDrinksDto: RecommendDrinksDto) {
    const requestedIds = [...new Set(recommendDrinksDto.ingredientIds)];
    const [knownIngredients, drinks] = await this.prisma.$transaction([
      this.prisma.ingredient.findMany({
        where: {
          id: {
            in: requestedIds,
          },
        },
        select: {
          id: true,
        },
      }),
      this.prisma.drink.findMany({
        where: {
          status: DrinkStatus.PUBLISHED,
        },
        include: recommendationDrinkInclude,
        orderBy: {
          name: 'asc',
        },
      }),
    ]);

    const selectedIngredientIds = new Set(
      knownIngredients.map((ingredient) => ingredient.id),
    );
    const ignoredIngredientIds = requestedIds.filter(
      (id) => !selectedIngredientIds.has(id),
    );
    const ranked = rankRecommendations(
      drinks.map((drink) => ({
        drink: serializeDrink(drink),
        ingredients: drink.ingredients.map((item) => ({
          id: item.ingredient.id,
          name: item.ingredient.name,
          role: item.role,
          substitutions: item.ingredient.substitutions.map((substitution) => ({
            compatibilityPercent: substitution.compatibilityPercent,
            note: substitution.note,
            substituteIngredient: {
              id: substitution.substituteIngredient.id,
              name: substitution.substituteIngredient.name,
            },
          })),
        })),
      })),
      selectedIngredientIds,
    );

    return {
      ...ranked,
      meta: {
        selectedCount: selectedIngredientIds.size,
        ignoredIngredientIds,
        thresholdPercent: RECOMMENDATION_THRESHOLD_PERCENT,
        assumedBasicIngredients: [...ASSUMED_BASIC_INGREDIENTS],
        rankingVersion: 2,
      },
    };
  }
}

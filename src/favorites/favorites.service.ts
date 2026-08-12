import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DrinkStatus, Prisma } from '@prisma/client';
import { AuthService } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { serializeDrink } from '../drinks/drink-presenter';
import { ListFavoritesQueryDto } from './dto/list-favorites-query.dto';

@Injectable()
export class FavoritesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async findAll(token: string, query: ListFavoritesQueryDto) {
    const user = await this.authService.getUserFromToken(token);
    const where = {
      userId: user.id,
      drink: {
        status: DrinkStatus.PUBLISHED,
      },
    };
    const [total, favorites] = await this.prisma.$transaction([
      this.prisma.favorite.count({ where }),
      this.prisma.favorite.findMany({
        where: {
          ...where,
        },
        include: {
          drink: {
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
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items: favorites.map((favorite) => ({
        drinkId: favorite.drinkId,
        createdAt: favorite.createdAt,
        drink: serializeDrink(favorite.drink),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async create(token: string, drinkId: string) {
    const user = await this.authService.getUserFromToken(token);

    const drink = await this.prisma.drink.findFirst({
      where: {
        id: drinkId,
        status: DrinkStatus.PUBLISHED,
      },
    });

    if (!drink) {
      throw new NotFoundException('Drink não encontrado');
    }

    try {
      await this.prisma.favorite.create({
        data: {
          userId: user.id,
          drinkId,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Este drink já está nos favoritos');
      }

      throw error;
    }

    return {
      success: true,
    };
  }

  async remove(token: string, drinkId: string) {
    const user = await this.authService.getUserFromToken(token);

    const favorite = await this.prisma.favorite.findUnique({
      where: {
        userId_drinkId: {
          userId: user.id,
          drinkId,
        },
      },
    });

    if (!favorite) {
      throw new NotFoundException('Favorito não encontrado');
    }

    await this.prisma.favorite.delete({
      where: {
        userId_drinkId: {
          userId: user.id,
          drinkId,
        },
      },
    });

    return {
      success: true,
    };
  }
}

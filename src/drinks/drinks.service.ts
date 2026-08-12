import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DrinkStatus, IngredientRole, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { serializeDrink } from './drink-presenter';
import { AdminListDrinksQueryDto } from './dto/admin-list-drinks-query.dto';
import { CreateDrinkDto } from './dto/create-drink.dto';
import { DrinkIngredientInputDto } from './dto/drink-ingredient-input.dto';
import { ListDrinksQueryDto } from './dto/list-drinks-query.dto';
import { UpdateDrinkDto } from './dto/update-drink.dto';

const drinkInclude = {
  category: true,
  ingredients: {
    include: {
      ingredient: true,
    },
    orderBy: {
      sortOrder: 'asc' as const,
    },
  },
};

@Injectable()
export class DrinksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListDrinksQueryDto) {
    const where = this.buildWhere(query, DrinkStatus.PUBLISHED);
    return this.findPage(where, query.page, query.limit);
  }

  async findAllForAdmin(query: AdminListDrinksQueryDto) {
    const where = this.buildWhere(query, query.status);
    return this.findPage(where, query.page, query.limit);
  }

  async findBySlug(slug: string) {
    const drink = await this.prisma.drink.findFirst({
      where: {
        slug,
        status: DrinkStatus.PUBLISHED,
      },
      include: drinkInclude,
    });

    if (!drink) {
      throw new NotFoundException('Drink não encontrado');
    }

    return serializeDrink(drink);
  }

  async create(createDrinkDto: CreateDrinkDto) {
    this.assertUniqueIngredients(createDrinkDto.ingredients);

    try {
      return await this.prisma.$transaction(async (transaction) => {
        await this.ensureCategoryExists(transaction, createDrinkDto.categoryId);

        const drink = await transaction.drink.create({
          data: {
            name: createDrinkDto.name,
            slug: createDrinkDto.slug ?? this.createSlug(createDrinkDto.name),
            description: createDrinkDto.description ?? null,
            instructions: createDrinkDto.instructions,
            imageUrl: createDrinkDto.imageUrl ?? null,
            isAlcoholic: createDrinkDto.isAlcoholic,
            status: createDrinkDto.status ?? DrinkStatus.DRAFT,
            categoryId: createDrinkDto.categoryId,
          },
        });

        await this.replaceIngredients(
          transaction,
          drink.id,
          createDrinkDto.ingredients,
        );

        const createdDrink = await transaction.drink.findUnique({
          where: { id: drink.id },
          include: drinkInclude,
        });

        if (!createdDrink) {
          throw new NotFoundException('Drink não encontrado após o cadastro');
        }

        return serializeDrink(createdDrink);
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async update(id: string, updateDrinkDto: UpdateDrinkDto) {
    if (updateDrinkDto.ingredients) {
      this.assertUniqueIngredients(updateDrinkDto.ingredients);
    }

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const existingDrink = await transaction.drink.findUnique({
          where: { id },
        });

        if (!existingDrink) {
          throw new NotFoundException('Drink não encontrado');
        }

        if (updateDrinkDto.categoryId) {
          await this.ensureCategoryExists(
            transaction,
            updateDrinkDto.categoryId,
          );
        }

        const data: Prisma.DrinkUncheckedUpdateInput = {};

        if (updateDrinkDto.name !== undefined) {
          data.name = updateDrinkDto.name;
        }
        if (updateDrinkDto.slug !== undefined) {
          data.slug = updateDrinkDto.slug;
        }
        if (updateDrinkDto.description !== undefined) {
          data.description = updateDrinkDto.description;
        }
        if (updateDrinkDto.instructions !== undefined) {
          data.instructions = updateDrinkDto.instructions;
        }
        if (updateDrinkDto.imageUrl !== undefined) {
          data.imageUrl = updateDrinkDto.imageUrl;
        }
        if (updateDrinkDto.isAlcoholic !== undefined) {
          data.isAlcoholic = updateDrinkDto.isAlcoholic;
        }
        if (updateDrinkDto.status !== undefined) {
          data.status = updateDrinkDto.status;
        }
        if (updateDrinkDto.categoryId !== undefined) {
          data.categoryId = updateDrinkDto.categoryId;
        }

        await transaction.drink.update({
          where: { id },
          data,
        });

        if (updateDrinkDto.ingredients) {
          await this.replaceIngredients(
            transaction,
            id,
            updateDrinkDto.ingredients,
          );
        }

        const updatedDrink = await transaction.drink.findUnique({
          where: { id },
          include: drinkInclude,
        });

        if (!updatedDrink) {
          throw new NotFoundException(
            'Drink não encontrado após a atualização',
          );
        }

        return serializeDrink(updatedDrink);
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async archive(id: string) {
    try {
      const drink = await this.prisma.drink.update({
        where: { id },
        data: { status: DrinkStatus.ARCHIVED },
        include: drinkInclude,
      });

      return serializeDrink(drink);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  private async findPage(where: Prisma.DrinkWhereInput, page = 1, limit = 20) {
    const [total, drinks] = await this.prisma.$transaction([
      this.prisma.drink.count({ where }),
      this.prisma.drink.findMany({
        where,
        include: drinkInclude,
        orderBy: {
          name: 'asc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      items: drinks.map(serializeDrink),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private buildWhere(
    query: ListDrinksQueryDto,
    status?: DrinkStatus,
  ): Prisma.DrinkWhereInput {
    const where: Prisma.DrinkWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (query.category) {
      where.category = {
        slug: query.category,
      };
    }

    if (query.alcoholic !== undefined) {
      where.isAlcoholic = query.alcoholic;
    }

    if (query.search) {
      where.OR = [
        {
          name: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          category: {
            name: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
        },
        {
          ingredients: {
            some: {
              ingredient: {
                name: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
            },
          },
        },
      ];
    }

    return where;
  }

  private async ensureCategoryExists(
    transaction: Prisma.TransactionClient,
    categoryId: string,
  ) {
    const category = await transaction.category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('Categoria não encontrada');
    }
  }

  private async replaceIngredients(
    transaction: Prisma.TransactionClient,
    drinkId: string,
    ingredients: DrinkIngredientInputDto[],
  ) {
    await transaction.drinkIngredient.deleteMany({
      where: { drinkId },
    });

    for (const [index, input] of ingredients.entries()) {
      let ingredient = await transaction.ingredient.findFirst({
        where: {
          name: {
            equals: input.name,
            mode: 'insensitive',
          },
        },
        select: { id: true },
      });

      ingredient ??= await transaction.ingredient.create({
        data: { name: input.name, slug: this.createSlug(input.name) },
        select: { id: true },
      });

      await transaction.drinkIngredient.create({
        data: {
          drinkId,
          ingredientId: ingredient.id,
          amount: input.amount?.replace(',', '.') ?? null,
          unit: input.unit ?? null,
          sortOrder: input.sortOrder ?? index,
          role: input.role ?? IngredientRole.ESSENTIAL,
        },
      });
    }
  }

  private assertUniqueIngredients(ingredients: DrinkIngredientInputDto[]) {
    const normalizedNames = ingredients.map((ingredient) =>
      ingredient.name.trim().toLocaleLowerCase('pt-BR'),
    );

    if (new Set(normalizedNames).size !== normalizedNames.length) {
      throw new BadRequestException(
        'Um drink não pode repetir o mesmo ingrediente',
      );
    }
  }

  private createSlug(value: string) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private handleWriteError(error: unknown): never {
    if (error instanceof BadRequestException) {
      throw error;
    }

    if (error instanceof NotFoundException) {
      throw error;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException('O slug do drink ou ingrediente já existe');
      }

      if (error.code === 'P2025') {
        throw new NotFoundException('Drink não encontrado');
      }
    }

    throw error;
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PantryGroupRole } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendationsService } from '../recommendations/recommendations.service';

const ingredientSelect = {
  id: true,
  name: true,
  slug: true,
  aliases: {
    select: { name: true },
    orderBy: { name: 'asc' as const },
  },
};
const MAX_GROUP_MEMBERS = 50;

type CreatePantryGroupInput = {
  name: string;
  eventAt?: string;
  location?: string;
  description?: string;
  expectedGuests?: number;
};

@Injectable()
export class PantryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly recommendationsService: RecommendationsService,
  ) {}

  async getPantry(userId: string) {
    const items = await this.prisma.userIngredient.findMany({
      where: { userId },
      include: { ingredient: { select: ingredientSelect } },
      orderBy: { ingredient: { name: 'asc' } },
    });

    return { items: items.map((item) => item.ingredient) };
  }

  async replacePantry(userId: string, inputIds: string[]) {
    const ingredientIds = [...new Set(inputIds)];
    const knownIngredients = await this.prisma.ingredient.findMany({
      where: { id: { in: ingredientIds } },
      select: { id: true },
    });

    if (knownIngredients.length !== ingredientIds.length) {
      throw new BadRequestException('Um ou mais ingredientes não existem');
    }

    await this.prisma.$transaction(async (transaction) => {
      await transaction.userIngredient.deleteMany({ where: { userId } });
      if (ingredientIds.length > 0) {
        await transaction.userIngredient.createMany({
          data: ingredientIds.map((ingredientId) => ({
            userId,
            ingredientId,
          })),
          skipDuplicates: true,
        });
      }
    });

    return this.getPantry(userId);
  }

  async getShoppingList(userId: string) {
    const items = await this.prisma.shoppingListItem.findMany({
      where: { userId },
      include: { ingredient: { select: ingredientSelect } },
      orderBy: [{ checked: 'asc' }, { ingredient: { name: 'asc' } }],
    });

    return {
      items: items.map((item) => ({
        id: item.id,
        checked: item.checked,
        ingredient: item.ingredient,
        createdAt: item.createdAt,
      })),
    };
  }

  async addShoppingItems(userId: string, inputIds: string[]) {
    const ingredientIds = [...new Set(inputIds)];
    const knownCount = await this.prisma.ingredient.count({
      where: { id: { in: ingredientIds } },
    });
    if (knownCount !== ingredientIds.length) {
      throw new BadRequestException('Um ou mais ingredientes não existem');
    }

    if (ingredientIds.length > 0) {
      await this.prisma.shoppingListItem.createMany({
        data: ingredientIds.map((ingredientId) => ({ userId, ingredientId })),
        skipDuplicates: true,
      });
    }

    return this.getShoppingList(userId);
  }

  async updateShoppingItem(
    userId: string,
    ingredientId: string,
    checked: boolean,
  ) {
    const updated = await this.prisma.shoppingListItem.updateMany({
      where: { userId, ingredientId },
      data: { checked },
    });
    if (updated.count === 0) {
      throw new NotFoundException('Item da lista de compras não encontrado');
    }

    return { success: true };
  }

  async removeShoppingItem(userId: string, ingredientId: string) {
    const removed = await this.prisma.shoppingListItem.deleteMany({
      where: { userId, ingredientId },
    });
    if (removed.count === 0) {
      throw new NotFoundException('Item da lista de compras não encontrado');
    }

    return { success: true };
  }

  async clearShoppingList(userId: string) {
    const removed = await this.prisma.shoppingListItem.deleteMany({
      where: { userId },
    });

    return { success: true, removedCount: removed.count };
  }

  async listGroups(userId: string) {
    const memberships = await this.prisma.pantryGroupMember.findMany({
      where: { userId },
      include: {
        group: {
          select: {
            id: true,
            name: true,
            inviteCode: true,
            eventAt: true,
            location: true,
            description: true,
            expectedGuests: true,
            createdAt: true,
            _count: { select: { members: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      items: memberships.map((membership) => ({
        id: membership.group.id,
        name: membership.group.name,
        inviteCode: membership.group.inviteCode,
        eventAt: membership.group.eventAt,
        location: membership.group.location,
        description: membership.group.description,
        expectedGuests: membership.group.expectedGuests,
        createdAt: membership.group.createdAt,
        role: membership.role,
        memberCount: membership.group._count.members,
      })),
    };
  }

  async createGroup(userId: string, input: CreatePantryGroupInput) {
    let eventAt: Date | undefined;
    if (input.eventAt) {
      eventAt = new Date(input.eventAt);
      if (Number.isNaN(eventAt.getTime()) || eventAt.getTime() <= Date.now()) {
        throw new BadRequestException('A data do evento deve estar no futuro');
      }
    }

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const inviteCode = randomBytes(4).toString('hex').toUpperCase();
      const existing = await this.prisma.pantryGroup.findUnique({
        where: { inviteCode },
        select: { id: true },
      });
      if (existing) {
        continue;
      }

      const group = await this.prisma.$transaction(async (transaction) => {
        const created = await transaction.pantryGroup.create({
          data: {
            name: input.name,
            inviteCode,
            eventAt,
            location: input.location,
            description: input.description,
            expectedGuests: input.expectedGuests,
            ownerId: userId,
          },
        });
        await transaction.pantryGroupMember.create({
          data: {
            groupId: created.id,
            userId,
            role: PantryGroupRole.OWNER,
          },
        });
        return created;
      });

      return {
        ...group,
        role: PantryGroupRole.OWNER,
        memberCount: 1,
      };
    }

    throw new BadRequestException('Não foi possível gerar um convite único');
  }

  async joinGroup(userId: string, inviteCode: string) {
    const group = await this.prisma.pantryGroup.findUnique({
      where: { inviteCode },
    });
    if (!group) {
      throw new NotFoundException('Grupo não encontrado');
    }

    const memberCount = await this.prisma.pantryGroupMember.count({
      where: { groupId: group.id },
    });
    if (memberCount >= MAX_GROUP_MEMBERS) {
      throw new BadRequestException(
        'O grupo atingiu o limite de participantes',
      );
    }

    await this.prisma.pantryGroupMember.upsert({
      where: { groupId_userId: { groupId: group.id, userId } },
      update: {},
      create: { groupId: group.id, userId },
    });
    return group;
  }

  async recommendForGroup(userId: string, groupId: string) {
    const membership = await this.prisma.pantryGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
      include: { group: true },
    });
    if (!membership) {
      throw new NotFoundException('Grupo não encontrado');
    }

    const [pantryItems, memberCount] = await Promise.all([
      this.prisma.userIngredient.findMany({
        where: {
          user: { groupMemberships: { some: { groupId } } },
        },
        select: { ingredientId: true },
        distinct: ['ingredientId'],
      }),
      this.prisma.pantryGroupMember.count({ where: { groupId } }),
    ]);
    const ingredientIds = pantryItems.map((item) => item.ingredientId);

    if (ingredientIds.length === 0) {
      return {
        items: [],
        nearMatches: [],
        meta: {
          groupId,
          groupName: membership.group.name,
          memberCount,
          sharedIngredientCount: 0,
        },
      };
    }

    const recommendations = await this.recommendationsService.recommend({
      ingredientIds,
    });
    return {
      ...recommendations,
      meta: {
        ...recommendations.meta,
        groupId,
        groupName: membership.group.name,
        memberCount,
        sharedIngredientCount: ingredientIds.length,
      },
    };
  }
}

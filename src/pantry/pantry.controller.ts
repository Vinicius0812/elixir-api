import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';
import { CreateGroupDto } from './dto/create-group.dto';
import { JoinGroupDto } from './dto/join-group.dto';
import { SetIngredientIdsDto } from './dto/set-ingredient-ids.dto';
import { UpdateShoppingItemDto } from './dto/update-shopping-item.dto';
import { PantryService } from './pantry.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class PantryController {
  constructor(private readonly pantryService: PantryService) {}

  @Get('pantry')
  getPantry(@Req() request: AuthenticatedRequest) {
    return this.pantryService.getPantry(request.user.id);
  }

  @Put('pantry')
  replacePantry(
    @Req() request: AuthenticatedRequest,
    @Body() dto: SetIngredientIdsDto,
  ) {
    return this.pantryService.replacePantry(request.user.id, dto.ingredientIds);
  }

  @Get('shopping-list')
  getShoppingList(@Req() request: AuthenticatedRequest) {
    return this.pantryService.getShoppingList(request.user.id);
  }

  @Post('shopping-list')
  addShoppingItems(
    @Req() request: AuthenticatedRequest,
    @Body() dto: SetIngredientIdsDto,
  ) {
    return this.pantryService.addShoppingItems(
      request.user.id,
      dto.ingredientIds,
    );
  }

  @Patch('shopping-list/:ingredientId')
  updateShoppingItem(
    @Req() request: AuthenticatedRequest,
    @Param('ingredientId') ingredientId: string,
    @Body() dto: UpdateShoppingItemDto,
  ) {
    return this.pantryService.updateShoppingItem(
      request.user.id,
      ingredientId,
      dto.checked,
    );
  }

  @Delete('shopping-list')
  clearShoppingList(@Req() request: AuthenticatedRequest) {
    return this.pantryService.clearShoppingList(request.user.id);
  }

  @Delete('shopping-list/:ingredientId')
  removeShoppingItem(
    @Req() request: AuthenticatedRequest,
    @Param('ingredientId') ingredientId: string,
  ) {
    return this.pantryService.removeShoppingItem(request.user.id, ingredientId);
  }

  @Get('groups')
  listGroups(@Req() request: AuthenticatedRequest) {
    return this.pantryService.listGroups(request.user.id);
  }

  @Post('groups')
  @Throttle({ default: { limit: 5, ttl: 60 * 60_000 } })
  createGroup(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateGroupDto,
  ) {
    return this.pantryService.createGroup(request.user.id, dto.name);
  }

  @Post('groups/join')
  @Throttle({ default: { limit: 5, ttl: 15 * 60_000 } })
  joinGroup(@Req() request: AuthenticatedRequest, @Body() dto: JoinGroupDto) {
    return this.pantryService.joinGroup(request.user.id, dto.inviteCode);
  }

  @Get('groups/:groupId/recommendations')
  recommendForGroup(
    @Req() request: AuthenticatedRequest,
    @Param('groupId') groupId: string,
  ) {
    return this.pantryService.recommendForGroup(request.user.id, groupId);
  }
}

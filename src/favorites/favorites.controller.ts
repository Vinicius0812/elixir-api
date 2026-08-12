import {
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { ListFavoritesQueryDto } from './dto/list-favorites-query.dto';

@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  findAll(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: ListFavoritesQueryDto,
  ) {
    return this.favoritesService.findAll(
      this.extractToken(authorization),
      query,
    );
  }

  @Post(':drinkId')
  create(
    @Headers('authorization') authorization: string | undefined,
    @Param('drinkId') drinkId: string,
  ) {
    return this.favoritesService.create(
      this.extractToken(authorization),
      drinkId,
    );
  }

  @Delete(':drinkId')
  remove(
    @Headers('authorization') authorization: string | undefined,
    @Param('drinkId') drinkId: string,
  ) {
    return this.favoritesService.remove(
      this.extractToken(authorization),
      drinkId,
    );
  }

  private extractToken(authorization?: string) {
    const token = authorization?.replace(/^Bearer\s+/i, '').trim();

    if (!token) {
      throw new UnauthorizedException('Sessão não informada');
    }

    return token;
  }
}

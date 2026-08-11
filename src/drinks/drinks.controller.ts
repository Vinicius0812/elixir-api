import { Controller, Get, Param, Query } from '@nestjs/common';
import { ListDrinksQueryDto } from './dto/list-drinks-query.dto';
import { DrinksService } from './drinks.service';

@Controller('drinks')
export class DrinksController {
  constructor(private readonly drinksService: DrinksService) {}

  @Get()
  findAll(@Query() query: ListDrinksQueryDto) {
    return this.drinksService.findAll(query);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.drinksService.findBySlug(slug);
  }
}

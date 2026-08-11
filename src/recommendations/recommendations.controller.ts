import { Body, Controller, Get, Post } from '@nestjs/common';
import { RecommendDrinksDto } from './dto/recommend-drinks.dto';
import { RecommendationsService } from './recommendations.service';

@Controller()
export class RecommendationsController {
  constructor(
    private readonly recommendationsService: RecommendationsService,
  ) {}

  @Get('ingredients')
  listIngredients() {
    return this.recommendationsService.listIngredients();
  }

  @Post('recommendations')
  recommend(@Body() recommendDrinksDto: RecommendDrinksDto) {
    return this.recommendationsService.recommend(recommendDrinksDto);
  }
}

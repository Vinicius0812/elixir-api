import { ArrayMaxSize, IsArray, IsString } from 'class-validator';

export class SetIngredientIdsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  ingredientIds: string[];
}

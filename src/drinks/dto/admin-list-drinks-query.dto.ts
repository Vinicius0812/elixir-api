import { DrinkStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { ListDrinksQueryDto } from './list-drinks-query.dto';

export class AdminListDrinksQueryDto extends ListDrinksQueryDto {
  @IsOptional()
  @IsEnum(DrinkStatus)
  status?: DrinkStatus;
}

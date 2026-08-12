import { Transform, Type } from 'class-transformer';
import { IngredientRole } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class DrinkIngredientInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : ''))
  name: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d+(?:[.,]\d{1,3})?$/, {
    message: 'a quantidade deve ser positiva e ter no máximo 3 casas decimais',
  })
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  amount?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  unit?: string;

  @IsOptional()
  @IsEnum(IngredientRole)
  role?: IngredientRole;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  sortOrder?: number;
}

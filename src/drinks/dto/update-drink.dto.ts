import { DrinkStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { DrinkIngredientInputDto } from './drink-ingredient-input.dto';

const normalizeOptionalText = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const normalizeRequiredText = (value: unknown) =>
  typeof value === 'string' ? value.trim() : undefined;

export class UpdateDrinkDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Transform(({ value }) => normalizeRequiredText(value))
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must contain only lowercase letters, numbers, and hyphens',
  })
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => normalizeOptionalText(value))
  description?: string | null;

  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(4000)
  @Transform(({ value }) => normalizeRequiredText(value))
  instructions?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(2048)
  @Transform(({ value }) => normalizeOptionalText(value))
  imageUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isAlcoholic?: boolean;

  @IsOptional()
  @IsEnum(DrinkStatus)
  status?: DrinkStatus;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  categoryId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => DrinkIngredientInputDto)
  ingredients?: DrinkIngredientInputDto[];
}

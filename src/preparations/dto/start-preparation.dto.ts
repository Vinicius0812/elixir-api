import { IsString, MaxLength, MinLength } from 'class-validator';

export class StartPreparationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  drinkId: string;
}

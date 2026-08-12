import { Module } from '@nestjs/common';
import { RecommendationsModule } from '../recommendations/recommendations.module';
import { AuthModule } from '../auth/auth.module';
import { PantryController } from './pantry.controller';
import { PantryService } from './pantry.service';

@Module({
  imports: [AuthModule, RecommendationsModule],
  controllers: [PantryController],
  providers: [PantryService],
})
export class PantryModule {}

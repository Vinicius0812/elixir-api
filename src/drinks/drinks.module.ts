import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminDrinksController } from './admin-drinks.controller';
import { DrinksController } from './drinks.controller';
import { DrinksService } from './drinks.service';

@Module({
  imports: [AuthModule],
  controllers: [DrinksController, AdminDrinksController],
  providers: [DrinksService],
})
export class DrinksModule {}

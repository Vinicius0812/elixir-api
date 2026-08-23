import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminDrinksController } from './admin-drinks.controller';
import { AdminUploadsController } from './admin-uploads.controller';
import { DrinkImageStorageService } from './drink-image-storage.service';
import { DrinksController } from './drinks.controller';
import { DrinksService } from './drinks.service';

@Module({
  imports: [AuthModule],
  controllers: [
    DrinksController,
    AdminDrinksController,
    AdminUploadsController,
  ],
  providers: [DrinksService, DrinkImageStorageService],
})
export class DrinksModule {}

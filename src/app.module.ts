import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriesModule } from './categories/categories.module';
import { DrinksModule } from './drinks/drinks.module';
import { AuthModule } from './auth/auth.module';
import { FavoritesModule } from './favorites/favorites.module';
import { validateEnvironment } from './config/environment';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { ObservabilityModule } from './observability/observability.module';
import { PantryModule } from './pantry/pantry.module';
import { PreparationsModule } from './preparations/preparations.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    PrismaModule,
    CategoriesModule,
    DrinksModule,
    AuthModule,
    FavoritesModule,
    RecommendationsModule,
    ObservabilityModule,
    PantryModule,
    PreparationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { RecommendationsService } from './../src/recommendations/recommendations.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const recommendationsService = {
    listIngredients: jest.fn(),
    recommend: jest.fn(),
  };

  beforeEach(async () => {
    recommendationsService.listIngredients.mockResolvedValue({
      items: [{ id: 'ingredient-1', name: 'Gin' }],
    });
    recommendationsService.recommend.mockResolvedValue({
      items: [],
      nearMatches: [],
      meta: {
        selectedCount: 1,
        ignoredIngredientIds: [],
        thresholdPercent: 60,
        assumedBasicIngredients: ['Água', 'Gelo', 'Açúcar'],
      },
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(RecommendationsService)
      .useValue(recommendationsService)
      .compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app as NestExpressApplication);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((response) => {
        const body = response.body as {
          name?: unknown;
          status?: unknown;
          timestamp?: unknown;
        };

        expect(body).toMatchObject({
          name: 'elixir-api',
          status: 'ok',
        });
        expect(body.timestamp).toEqual(expect.any(String));
      });
  });

  it('/admin/drinks (POST) rejects anonymous access', () => {
    return request(app.getHttpServer())
      .post('/admin/drinks')
      .send({})
      .expect(401);
  });

  it('/ingredients (GET) exposes the public ingredient catalog', () => {
    return request(app.getHttpServer())
      .get('/ingredients')
      .expect(200)
      .expect({ items: [{ id: 'ingredient-1', name: 'Gin' }] });
  });

  it('/recommendations (POST) accepts a transient ingredient selection', () => {
    return request(app.getHttpServer())
      .post('/recommendations')
      .send({ ingredientIds: ['ingredient-1'] })
      .expect(201)
      .expect((response) => {
        expect(response.body).toMatchObject({
          items: [],
          nearMatches: [],
          meta: {
            selectedCount: 1,
            thresholdPercent: 60,
          },
        });
        expect(recommendationsService.recommend).toHaveBeenCalledWith({
          ingredientIds: ['ingredient-1'],
        });
      });
  });

  it('/recommendations (POST) rejects an empty selection', () => {
    return request(app.getHttpServer())
      .post('/recommendations')
      .send({ ingredientIds: [] })
      .expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});

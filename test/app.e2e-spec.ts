import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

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

  afterEach(async () => {
    await app.close();
  });
});

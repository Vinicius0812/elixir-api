import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: PrismaService,
          useValue: { $queryRaw: jest.fn() },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return the application health payload', () => {
      expect(appController.getHealth()).toMatchObject({
        name: 'elixir-api',
        status: 'ok',
      });
    });
  });

  describe('health probes', () => {
    it('returns a liveness payload', () => {
      expect(appController.getLiveness()).toMatchObject({ status: 'ok' });
    });
  });
});

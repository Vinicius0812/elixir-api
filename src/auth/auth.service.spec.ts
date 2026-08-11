import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('signed-token'),
            verifyAsync: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('registers a user and returns a token', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'user-1',
      name: 'Vinicius',
      email: 'teste@elixir.app',
      role: UserRole.USER,
      createdAt: new Date('2026-04-23T00:00:00.000Z'),
    });

    const result = await service.register({
      name: 'Vinicius',
      email: 'teste@elixir.app',
      password: '12345678',
    });

    expect(result.accessToken).toBe('signed-token');
    expect(result.user.name).toBe('Vinicius');
    expect(result.user.email).toBe('teste@elixir.app');
    expect(result.user.role).toBe(UserRole.USER);
    expect(prisma.user.create).toHaveBeenCalled();
  });

  it('rejects duplicated email registration', async () => {
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.7.0',
      }),
    );

    await expect(
      service.register({
        name: 'Vinicius',
        email: 'teste@elixir.app',
        password: '12345678',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid login credentials', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'teste@elixir.app',
        password: 'errada123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

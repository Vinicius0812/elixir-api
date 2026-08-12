import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';

describe('AuthService', () => {
  let service: AuthService;
  type PrismaMock = {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    refreshToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
    };
    accountToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let prisma: PrismaMock;
  let emailService: {
    sendVerification: jest.Mock;
    sendPasswordReset: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      accountToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    prisma.$transaction = jest.fn(
      async (input: unknown[] | ((client: PrismaMock) => unknown)) => {
        if (typeof input === 'function') {
          return input(prisma);
        }

        return Promise.all(input);
      },
    );
    prisma.accountToken.updateMany.mockResolvedValue({ count: 1 });
    prisma.accountToken.create.mockResolvedValue({ id: 'account-token-1' });
    prisma.refreshToken.create.mockResolvedValue({ id: 'refresh-token-1' });
    emailService = {
      sendVerification: jest.fn().mockResolvedValue(undefined),
      sendPasswordReset: jest.fn().mockResolvedValue(undefined),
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
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((_key: string, fallback?: unknown) => fallback ?? 30),
          },
        },
        {
          provide: EmailService,
          useValue: emailService,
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
      emailVerifiedAt: null,
      createdAt: new Date('2026-04-23T00:00:00.000Z'),
    });

    const result = await service.register({
      name: 'Vinicius',
      email: 'teste@elixir.app',
      password: '12345678',
    });

    expect(result.accessToken).toBe('signed-token');
    expect(result.refreshToken).toEqual(expect.any(String));
    expect(result.user.name).toBe('Vinicius');
    expect(result.user.email).toBe('teste@elixir.app');
    expect(result.user.role).toBe(UserRole.USER);
    expect(prisma.user.create).toHaveBeenCalled();
    expect(prisma.accountToken.create).toHaveBeenCalled();
    expect(emailService.sendVerification).toHaveBeenCalledWith(
      'teste@elixir.app',
      'Vinicius',
      expect.any(String),
    );
    expect(prisma.refreshToken.create).toHaveBeenCalled();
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

  it('rotates a valid refresh token and revokes the previous token', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'refresh-token-1',
      tokenHash: 'stored-hash',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: 'user-1',
        name: 'Vinicius',
        email: 'teste@elixir.app',
        role: UserRole.USER,
        emailVerifiedAt: new Date('2026-08-12T00:00:00.000Z'),
        createdAt: new Date('2026-04-23T00:00:00.000Z'),
      },
    });
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.refresh('a'.repeat(64));

    expect(result.accessToken).toBe('signed-token');
    expect(result.refreshToken).not.toBe('a'.repeat(64));
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'refresh-token-1', revokedAt: null },
      }),
    );
  });

  it('returns a generic response when a reset email is unknown', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.requestPasswordReset('desconhecido@elixir.app'),
    ).resolves.toMatchObject({ accepted: true });
    expect(emailService.sendPasswordReset).not.toHaveBeenCalled();
  });
});

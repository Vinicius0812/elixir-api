import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AccountTokenType, Prisma, UserRole } from '@prisma/client';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

type AuthUser = {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
  emailVerifiedAt: Date | null;
  createdAt: Date;
};

const scryptAsync = promisify(scrypt);
const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  async register(registerDto: RegisterDto) {
    try {
      const user = await this.prisma.user.create({
        data: {
          name: registerDto.name.trim(),
          email: registerDto.email.trim().toLowerCase(),
          passwordHash: await this.hashPassword(registerDto.password),
        },
      });

      await this.issueVerificationEmail(user);
      return this.createSession(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Este e-mail já está em uso');
      }

      throw error;
    }
  }

  async login(loginDto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        email: loginDto.email.trim().toLowerCase(),
      },
    });

    if (
      !user ||
      !(await this.verifyPassword(loginDto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    return this.createSession(user);
  }

  async refresh(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const now = new Date();

    return this.prisma.$transaction(async (transaction) => {
      const storedToken = await transaction.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });

      if (
        !storedToken ||
        storedToken.revokedAt ||
        storedToken.expiresAt <= now
      ) {
        throw new UnauthorizedException('Sessão inválida ou expirada');
      }

      const revoked = await transaction.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      if (revoked.count !== 1) {
        throw new UnauthorizedException('Esta sessão já foi renovada');
      }

      return this.createSession(storedToken.user, transaction);
    });
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: this.hashToken(refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return { success: true };
  }

  async logoutAll(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { success: true };
  }

  async requestEmailVerification(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user && !user.emailVerifiedAt) {
      await this.issueVerificationEmail(user);
    }

    return this.genericEmailResponse();
  }

  async verifyEmail(token: string) {
    const storedToken = await this.findValidAccountToken(
      token,
      AccountTokenType.EMAIL_VERIFICATION,
    );
    const now = new Date();

    const user = await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.accountToken.updateMany({
        where: { id: storedToken.id, consumedAt: null },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException('Este link já foi utilizado');
      }

      return transaction.user.update({
        where: { id: storedToken.userId },
        data: { emailVerifiedAt: now },
      });
    });

    return { user: this.serializeUser(user) };
  }

  async requestPasswordReset(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user) {
      const token = await this.createAccountToken(
        user.id,
        AccountTokenType.PASSWORD_RESET,
        PASSWORD_RESET_TOKEN_TTL_MS,
      );

      try {
        await this.emailService.sendPasswordReset(user.email, user.name, token);
      } catch (error) {
        this.logger.error(
          `Could not deliver password reset email for user ${user.id}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }

    return this.genericEmailResponse();
  }

  async resetPassword(token: string, password: string) {
    const storedToken = await this.findValidAccountToken(
      token,
      AccountTokenType.PASSWORD_RESET,
    );
    const now = new Date();

    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.accountToken.updateMany({
        where: { id: storedToken.id, consumedAt: null },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException('Este link já foi utilizado');
      }

      await transaction.user.update({
        where: { id: storedToken.userId },
        data: { passwordHash: await this.hashPassword(password) },
      });
      await transaction.refreshToken.updateMany({
        where: { userId: storedToken.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    return { success: true };
  }

  getProfile(user: AuthUser) {
    return {
      user: this.serializeUser(user),
    };
  }

  async getUserFromToken(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
        name?: string | null;
      }>(token);

      const user = await this.prisma.user.findUnique({
        where: {
          id: payload.sub,
        },
      });

      if (!user) {
        throw new UnauthorizedException('A conta não existe mais');
      }

      return user;
    } catch {
      throw new UnauthorizedException('Sessão inválida ou expirada');
    }
  }

  private async createSession(
    user: AuthUser & { passwordHash?: string },
    transaction: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const serializedUser = this.serializeUser(user);
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshTtlDays = this.configService.get<number>(
      'REFRESH_TOKEN_TTL_DAYS',
    );

    await transaction.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(
          Date.now() + (refreshTtlDays ?? 30) * 24 * 60 * 60 * 1000,
        ),
      },
    });

    return {
      accessToken: this.jwtService.sign({
        sub: serializedUser.id,
        email: serializedUser.email,
        name: serializedUser.name,
        role: serializedUser.role,
      }),
      refreshToken,
      user: serializedUser,
    };
  }

  private serializeUser(user: AuthUser) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      emailVerified: Boolean(user.emailVerifiedAt),
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
    };
  }

  private async issueVerificationEmail(user: AuthUser) {
    if (user.emailVerifiedAt) {
      return;
    }

    const token = await this.createAccountToken(
      user.id,
      AccountTokenType.EMAIL_VERIFICATION,
      VERIFICATION_TOKEN_TTL_MS,
    );

    try {
      await this.emailService.sendVerification(user.email, user.name, token);
    } catch (error) {
      this.logger.error(
        `Could not deliver verification email for user ${user.id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private async createAccountToken(
    userId: string,
    type: AccountTokenType,
    ttlMs: number,
  ) {
    const token = randomBytes(48).toString('base64url');

    await this.prisma.$transaction([
      this.prisma.accountToken.updateMany({
        where: { userId, type, consumedAt: null },
        data: { consumedAt: new Date() },
      }),
      this.prisma.accountToken.create({
        data: {
          userId,
          type,
          tokenHash: this.hashToken(token),
          expiresAt: new Date(Date.now() + ttlMs),
        },
      }),
    ]);

    return token;
  }

  private async findValidAccountToken(token: string, type: AccountTokenType) {
    const storedToken = await this.prisma.accountToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
    });

    if (
      !storedToken ||
      storedToken.type !== type ||
      storedToken.consumedAt ||
      storedToken.expiresAt <= new Date()
    ) {
      throw new BadRequestException('Link inválido ou expirado');
    }

    return storedToken;
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private genericEmailResponse() {
    return {
      accepted: true,
      message: 'Se a conta existir, enviaremos um e-mail em instantes.',
    };
  }

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
    const hash = derivedKey.toString('hex');

    return `${salt}:${hash}`;
  }

  private async verifyPassword(password: string, passwordHash: string) {
    const [salt, storedHash] = passwordHash.split(':');

    if (!salt || !storedHash) {
      return false;
    }

    const computedHash = (await scryptAsync(password, salt, 64)) as Buffer;
    const storedHashBuffer = Buffer.from(storedHash, 'hex');

    if (computedHash.length !== storedHashBuffer.length) {
      return false;
    }

    return timingSafeEqual(computedHash, storedHashBuffer);
  }
}

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '@prisma/client';
import { randomBytes, scrypt } from 'crypto';
import { Pool } from 'pg';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;

  return `${salt}:${derivedKey.toString('hex')}`;
}

async function createAdmin() {
  const email = process.argv[2]?.trim().toLowerCase();
  const name = process.argv[3]?.trim() || 'Administrador';
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

  if (!email) {
    throw new Error(
      'Usage: npm run admin:create -- usuario@exemplo.com "Nome"',
    );
  }

  if (!connectionString) {
    throw new Error('DIRECT_URL or DATABASE_URL must be configured');
  }

  const temporaryPassword = `Elx!7${randomBytes(18).toString('base64url')}`;
  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: await hashPassword(temporaryPassword),
        role: UserRole.ADMIN,
      },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    console.log(`Administrator created: ${user.email} (${user.id})`);
    console.log(`Temporary password: ${temporaryPassword}`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

void createAdmin().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(`Unable to create administrator: ${message}`);
  process.exitCode = 1;
});

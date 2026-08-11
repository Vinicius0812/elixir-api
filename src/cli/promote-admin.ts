import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '@prisma/client';
import { Pool } from 'pg';

async function promoteAdmin() {
  const email = process.argv[2]?.trim().toLowerCase();
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

  if (!email) {
    throw new Error('Usage: npm run admin:promote -- usuario@exemplo.com');
  }

  if (!connectionString) {
    throw new Error('DIRECT_URL or DATABASE_URL must be configured');
  }

  const pool = new Pool({ connectionString });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const user = await prisma.user.update({
      where: { email },
      data: { role: UserRole.ADMIN },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    console.log(`Administrator promoted: ${user.email} (${user.id})`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

void promoteAdmin().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(`Unable to promote administrator: ${message}`);
  process.exitCode = 1;
});

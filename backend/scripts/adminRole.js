require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const [action, email] = process.argv.slice(2);

  if (!['grant', 'revoke'].includes(action) || !email) {
    throw new Error('Usage: node scripts/adminRole.js <grant|revoke> <email>');
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' } },
    select: { id: true, email: true, username: true, role: true },
  });

  if (!user) {
    throw new Error(`No user found with email: ${email}`);
  }

  const targetRole = action === 'grant' ? 'ADMIN' : 'USER';

  if (user.role === targetRole) {
    console.log(`@${user.username} (${user.email}) is already ${targetRole}.`);
    return;
  }

  if (action === 'revoke') {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    if (adminCount <= 1) {
      throw new Error('Cannot revoke the last remaining admin.');
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { role: targetRole },
  });

  console.log(`@${user.username} (${user.email}) is now ${targetRole}.`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

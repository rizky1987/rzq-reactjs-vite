import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { BRANCH_IDS } from './branch.seed';
import { ROLES } from '@/lib/constant';

export async function seedUsers(prisma: PrismaClient) {
  console.log('⏳ Seeding users...');
  const hashedPassword = bcrypt.hashSync('password123', 10);

  await Promise.all([
    prisma.user.upsert({
      where: { email: 'superadmin@rizky.com' },
      update: { name: 'Rizky Superadmin', password: hashedPassword, role: ROLES.SUPERADMIN, branchId: null },
      create: {
        id: crypto.randomUUID(),
        name: 'Rizky Superadmin',
        email: 'superadmin@rizky.com',
        password: hashedPassword,
        role: ROLES.SUPERADMIN,
        branchId: null,
      },
    }),

    prisma.user.upsert({
      where: { email: 'admin@rizky.com' },
      update: { name: 'Rizky Admin', password: hashedPassword, role: ROLES.ADMIN, branchId: BRANCH_IDS.jakarta },
      create: {
        id: crypto.randomUUID(),
        name: 'Rizky Admin',
        email: 'admin@rizky.com',
        password: hashedPassword,
        role: ROLES.ADMIN,
        branchId: BRANCH_IDS.jakarta,
      },
    }),

    prisma.user.upsert({
      where: { email: 'user@rizky.com' },
      update: { name: 'Rizky User', password: hashedPassword, role: ROLES.USER, branchId: BRANCH_IDS.surabaya },
      create: {
        id: crypto.randomUUID(),
        name: 'Rizky User',
        email: 'user@rizky.com',
        password: hashedPassword,
        role: ROLES.USER,
        branchId: BRANCH_IDS.surabaya,
      },
    }),
  ]);

  console.log('✅ Users seeded successfully!');
}
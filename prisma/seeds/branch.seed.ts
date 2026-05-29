import { PrismaClient } from '@prisma/client';

export const BRANCH_IDS = {
  jakarta:  '10000000-0000-0000-0000-000000000001',
  surabaya: '10000000-0000-0000-0000-000000000002',
};

export async function seedBranches(prisma: PrismaClient) {
  console.log('⏳ Seeding branches...');

  await Promise.all([
    prisma.branch.upsert({
      where: { name: 'Cabang Jakarta' },
      update: { address: 'Jl. Sudirman No. 1, Jakarta', phone: '021-1234567' },
      create: {
        id: BRANCH_IDS.jakarta,
        name: 'Cabang Jakarta',
        address: 'Jl. Sudirman No. 1, Jakarta',
        phone: '021-1234567',
      },
    }),
    prisma.branch.upsert({
      where: { name: 'Cabang Surabaya' },
      update: { address: 'Jl. Tunjungan No. 5, Surabaya', phone: '031-7654321' },
      create: {
        id: BRANCH_IDS.surabaya,
        name: 'Cabang Surabaya',
        address: 'Jl. Tunjungan No. 5, Surabaya',
        phone: '031-7654321',
      },
    }),
  ]);

  console.log('✅ Branches seeded successfully!');
}

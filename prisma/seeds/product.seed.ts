import { PrismaClient } from '@prisma/client';
import { BRANCH_IDS } from './branch.seed';

export async function seedProducts(prisma: PrismaClient) {
  console.log('⏳ Seeding products...');

  await Promise.all([
    prisma.product.upsert({
      where: { name: 'Mountain Gear X1' },
      update: {
        description: 'Professional climbing equipment.',
        price: 129,
        image: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=800&q=80',
        status: 'In Stock',
        branchId: BRANCH_IDS.jakarta,
      },
      create: {
        name: 'Mountain Gear X1',
        description: 'Professional climbing equipment.',
        price: 129,
        image: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=800&q=80',
        status: 'In Stock',
        branchId: BRANCH_IDS.jakarta,
      },
    }),

    prisma.product.upsert({
      where: { name: 'Mountain Gear X2' },
      update: {
        description: 'Professional climbing equipment.',
        price: 139,
        image: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=800&q=80',
        status: 'In Stock',
        branchId: BRANCH_IDS.surabaya,
      },
      create: {
        name: 'Mountain Gear X2',
        description: 'Professional climbing equipment.',
        price: 139,
        image: 'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=800&q=80',
        status: 'In Stock',
        branchId: BRANCH_IDS.surabaya,
      },
    }),
  ]);

  console.log('✅ Products seeded successfully!');
}
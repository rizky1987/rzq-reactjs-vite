import prismaClient from '@/lib/prisma';
import { Product } from '@/app/(admin)/product/types/product.type';

// ─── Repository interface (inject a mock in tests) ────────────────────────────

export interface ProductDb {
  product: {
    findMany(args?: {
      where?: { branchId?: string };
      orderBy?: { createdAt: 'asc' | 'desc' };
    }): Promise<Product[]>;
    create(args: { data: Omit<Product, 'id'> }): Promise<Product>;
    update(args: { where: { id: string }; data: Partial<Omit<Product, 'id'>> }): Promise<Product>;
    delete(args: { where: { id: string } }): Promise<Product>;
  };
}

// Adapts the real Prisma client to the narrow ProductDb interface.
// Casts are needed because Prisma's return types are generic-heavy.
const defaultDb: ProductDb = {
  product: {
    findMany: (args) => prismaClient.product.findMany(args) as Promise<Product[]>,
    create: (args) => prismaClient.product.create(args) as Promise<Product>,
    update: (args) => prismaClient.product.update(args) as Promise<Product>,
    delete: (args) => prismaClient.product.delete(args) as Promise<Product>,
  },
};

// ─── Service functions ────────────────────────────────────────────────────────

export async function getProducts(
  branchId?: string | null,
  db: ProductDb = defaultDb,
): Promise<Product[]> {
  return db.product.findMany({
    where: branchId ? { branchId } : undefined,
    orderBy: { createdAt: 'desc' },
  });
}

export async function createProduct(
  data: Omit<Product, 'id'>,
  db: ProductDb = defaultDb,
) {
  return db.product.create({ data });
}

export async function updateProduct(
  id: string,
  data: Partial<Omit<Product, 'id'>>,
  db: ProductDb = defaultDb,
) {
  return db.product.update({ where: { id }, data });
}

export async function deleteProduct(id: string, db: ProductDb = defaultDb) {
  return db.product.delete({ where: { id } });
}

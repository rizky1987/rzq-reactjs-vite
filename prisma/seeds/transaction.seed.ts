import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

// ── Product catalog used across all transactions ─────────────────────────────
const PRODUCTS = [
  { name: 'Wireless Earbuds',       price: 79,  weight: 5 },
  { name: 'Fitness Tracker Watch',  price: 199, weight: 4 },
  { name: 'Running Shoes Pro',      price: 89,  weight: 4 },
  { name: 'Portable Water Bottle',  price: 35,  weight: 4 },
  { name: 'Tech Backpack 30L',      price: 149, weight: 3 },
  { name: 'Mountain Gear X1',       price: 129, weight: 3 },
  { name: 'Mountain Gear X2',       price: 139, weight: 3 },
  { name: 'Yoga Mat Premium',       price: 55,  weight: 3 },
  { name: 'LED Headlamp',           price: 45,  weight: 3 },
  { name: 'Camping Tent 4-Person',  price: 259, weight: 2 },
];

const CUSTOMERS = [
  { name: 'Rizky Maulana',   email: 'rizky.maulana@gmail.com' },
  { name: 'Budi Santoso',    email: 'budi.santoso@gmail.com' },
  { name: 'Siti Rahayu',     email: 'siti.rahayu@yahoo.com' },
  { name: 'Ahmad Fauzi',     email: 'ahmad.fauzi@gmail.com' },
  { name: 'Diana Putri',     email: 'diana.putri@hotmail.com' },
  { name: 'Eko Prasetyo',    email: 'eko.prasetyo@gmail.com' },
  { name: 'Fitri Handayani', email: 'fitri.h@gmail.com' },
  { name: 'Gunawan Saputra', email: 'gunawan.s@gmail.com' },
  { name: 'Heni Kurniawati', email: 'heni.k@yahoo.com' },
  { name: 'Irwan Setiawan',  email: 'irwan.s@gmail.com' },
  { name: 'Juliana Dewi',    email: 'juliana.d@gmail.com' },
  { name: 'Kurniawan Adi',   email: 'kurniawan.a@gmail.com' },
  { name: 'Larasati Putri',  email: 'larasati.p@hotmail.com' },
  { name: 'Maman Suparman',  email: 'maman.s@gmail.com' },
  { name: 'Nurul Hidayah',   email: 'nurul.h@yahoo.com' },
];

const PAYMENT_METHODS = ['CREDIT_CARD', 'BANK_TRANSFER', 'CASH', 'EWALLET'];

// 70% COMPLETED, 20% PENDING, 10% CANCELLED — gives a realistic conversion rate
const STATUS_POOL = [
  'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED', 'COMPLETED',
  'COMPLETED', 'COMPLETED',
  'PENDING', 'PENDING',
  'CANCELLED',
] as const;

// Month buckets — grows month-over-month to show an upward trend
const MONTHS = [
  { year: 2025, month: 12, count: 32 },
  { year: 2026, month: 1,  count: 41 },
  { year: 2026, month: 2,  count: 38 },
  { year: 2026, month: 3,  count: 52 },
  { year: 2026, month: 4,  count: 58 },
  { year: 2026, month: 5,  count: 45 }, // partial — up to the 25th
];

// ── Helpers ──────────────────────────────────────────────────────────────────
const randomInt   = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const randomFrom  = <T>(arr: readonly T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];

const totalWeight = PRODUCTS.reduce((s, p) => s + p.weight, 0);

const randomProduct = () => {
  let r = Math.random() * totalWeight;
  for (const p of PRODUCTS) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return PRODUCTS[PRODUCTS.length - 1];
};

const randomDateInMonth = (year: number, month: number): Date => {
  const lastDay = new Date(year, month, 0).getDate();
  // For May 2026 cap at the 25th so dates don't exceed today
  const cap = year === 2026 && month === 5 ? 25 : lastDay;
  const day  = randomInt(1, cap);
  return new Date(year, month - 1, day, randomInt(8, 21), randomInt(0, 59), randomInt(0, 59));
};

// ── Main export ───────────────────────────────────────────────────────────────
export async function seedTransactions(prisma: PrismaClient) {
  console.log('⏳ Seeding transactions...');

  // Idempotent — wipe and recreate each run
  await prisma.transaction.deleteMany();
  console.log('   🗑  Cleared existing transaction data');

  let totalCreated = 0;

  for (const { year, month, count } of MONTHS) {
    const label = `${year}-${String(month).padStart(2, '0')}`;

    for (let i = 0; i < count; i++) {
      const customer      = randomFrom(CUSTOMERS);
      const status        = randomFrom(STATUS_POOL);
      const paymentMethod = randomFrom(PAYMENT_METHODS);
      const createdAt     = randomDateInMonth(year, month);

      // Pick 1–3 products per transaction
      const itemCount = randomInt(1, 3);
      const items: { productName: string; quantity: number; price: number; subtotal: number }[] = [];

      for (let j = 0; j < itemCount; j++) {
        const product  = randomProduct();
        const quantity = randomInt(1, 4);
        const subtotal = product.price * quantity;
        items.push({ productName: product.name, quantity, price: product.price, subtotal });
      }

      const totalAmount = items.reduce((s, it) => s + it.subtotal, 0);

      await prisma.transaction.create({
        data: {
          id:            crypto.randomUUID(),
          customerName:  customer.name,
          customerEmail: customer.email,
          amount:        totalAmount,
          status,
          paymentMethod,
          createdAt,
          items: {
            create: items.map(it => ({
              id:          crypto.randomUUID(),
              productName: it.productName,
              quantity:    it.quantity,
              price:       it.price,
              subtotal:    it.subtotal,
            })),
          },
        },
      });

      totalCreated++;
    }

    console.log(`   ✔  ${label}: ${count} transactions inserted`);
  }

  console.log(`✅ Transactions seeded — ${totalCreated} records created`);

  // Refresh all materialized views concurrently so dashboard sees fresh data.
  // CONCURRENTLY avoids an exclusive lock — safe even if the app is already
  // serving requests. Requires each view to have a UNIQUE index (see migrations).
  console.log('⏳ Refreshing materialized views (CONCURRENTLY)...');
  try {
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_revenue`;
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_revenue`;
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_product_revenue`;
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_transaction_summary`;
    console.log('✅ Materialized views refreshed (CONCURRENTLY)');
  } catch (err) {
    console.warn('⚠️  Could not refresh materialized views (run migration first):', err);
  }
}

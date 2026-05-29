import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg'; 
import pg from 'pg';                          
import fs from 'fs';
import path from 'path';
import { seedBranches } from './seeds/branch.seed';
import { seedProducts } from './seeds/product.seed';
import { seedUsers } from './seeds/user.seed';
import { seedTransactions } from './seeds/transaction.seed';

if (!process.env.DATABASE_URL) {
  const envFiles = ['.env.local', '.env'];
  for (const envFile of envFiles) {
    try {
      const envPath = path.resolve(process.cwd(), envFile);
      if (fs.existsSync(envPath)) {
        const envConfig = fs.readFileSync(envPath, 'utf-8');
        envConfig.split('\n').forEach((line) => {
          const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
          if (match) {
            const key = match[1];
            let value = match[2] || '';
            if (value.length > 0 && value.startsWith('"') && value.endsWith('"')) {
              value = value.substring(1, value.length - 1);
            }
            if (!process.env[key]) process.env[key] = value.trim();
          }
        });
        if (process.env.DATABASE_URL) break;
      }
    } catch (err) {
      console.error(`Failed to read file ${envFile}:`, err);
    }
  }
}

if (!process.env.DATABASE_URL) {
  console.error("❌ ERROR: DATABASE_URL not found in environment!");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Start database seeding...');
  
  await seedBranches(prisma);
  await seedUsers(prisma);
  await seedProducts(prisma);
  await seedTransactions(prisma);
  
  console.log('\n All database seeds completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Database seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end(); 
  });
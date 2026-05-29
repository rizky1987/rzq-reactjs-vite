import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getSessionByToken } from '@/services/auth.service';
import { logger } from '@/lib/logger';
import { redis } from '@/lib/redis';
import prisma from '@/lib/prisma';
import type {
  DashboardData,
  DashboardSummary,
  MonthlyRevenue,
  ProductRevenue,
  RecentTransaction,
} from '@/app/(admin)/dashboard/types/dashboard.types';

async function resolveSession() {
  const token = (await cookies()).get('auth_token')?.value ?? null;
  return getSessionByToken(token, { cache: redis });
}

export async function GET() {
  try {
    const session = await resolveSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized. Please log in first.' }, { status: 401 });
    }

    const [summaryRows, monthlyRevenue, productRevenue, recentTransactions] = await Promise.all([
      prisma.$queryRaw<DashboardSummary[]>`
        SELECT
          total_transactions,
          completed,
          pending,
          cancelled,
          total_revenue::text,
          revenue_this_month::text,
          revenue_last_month::text
        FROM mv_transaction_summary
        LIMIT 1
      `,
      prisma.$queryRaw<MonthlyRevenue[]>`
        SELECT
          month,
          month_label,
          total_orders,
          total_revenue::text,
          avg_order_value::text
        FROM mv_monthly_revenue
        ORDER BY month ASC
      `,
      prisma.$queryRaw<ProductRevenue[]>`
        SELECT
          product_name,
          total_sold,
          total_revenue::text
        FROM mv_product_revenue
        ORDER BY total_revenue DESC
      `,
      prisma.$queryRaw<RecentTransaction[]>`
        SELECT
          id,
          "customerName",
          amount::text,
          status,
          "paymentMethod",
          "createdAt"::text
        FROM "Transaction"
        ORDER BY "createdAt" DESC
        LIMIT 10
      `,
    ]);

    const data: DashboardData = {
      summary:            summaryRows[0] ?? null,
      monthlyRevenue,
      productRevenue,
      recentTransactions,
    };

    return NextResponse.json(data);
  } catch (error) {
    await logger.error('Failed to fetch dashboard data', error, {
      location: 'api/dashboard -> GET',
    });
    return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 });
  }
}

export async function POST() {
  try {
    const session = await resolveSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized. Please log in first.' }, { status: 401 });
    }

    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_revenue`;
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_revenue`;
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_product_revenue`;
    await prisma.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY mv_transaction_summary`;

    return NextResponse.json({ message: 'Materialized views refreshed' });
  } catch (error) {
    await logger.error('Failed to refresh materialized views', error, {
      location: 'api/dashboard -> POST',
    });
    return NextResponse.json({ error: 'Failed to refresh dashboard views' }, { status: 500 });
  }
}

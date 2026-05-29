'use client';

import { useState, useEffect } from 'react';
import type { DashboardData, DashboardSummary } from '../types/dashboard.types';

const fmt = (value: string | undefined) => {
  const n = parseFloat(value ?? '0');
  return isNaN(n) ? '$0.00' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
};

const statusLabel = (s: string) =>
  s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const paymentLabel = (s: string | null) =>
  s ? s.replace(/_/g, ' ') : '—';

const calcGrowth = (summary: DashboardSummary | null): { pct: string; up: boolean } => {
  if (!summary) return { pct: '0.0', up: true };
  const curr = parseFloat(summary.revenue_this_month);
  const prev  = parseFloat(summary.revenue_last_month);
  if (prev === 0) return { pct: '0.0', up: true };
  const pct = ((curr - prev) / prev) * 100;
  return { pct: Math.abs(pct).toFixed(1), up: pct >= 0 };
};

export function useDashboard() {
  const [data, setData]           = useState<DashboardData | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = () => {
    setLoading(true);
    fetch('/api/dashboard')
      .then(r => {
        if (!r.ok) throw new Error('Failed to fetch dashboard data');
        return r.json();
      })
      .then((json: DashboardData) => setData(json))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const refreshViews = async () => {
    setRefreshing(true);
    try {
      await fetch('/api/dashboard', { method: 'POST' });
      fetchData();
    } finally {
      setRefreshing(false);
    }
  };

  // ── Chart data ─────────────────────────────────────────────────────────────
  const salesReport = {
    labels: data?.monthlyRevenue?.map(m => m.month_label) ?? [],
    data:   data?.monthlyRevenue?.map(m => parseFloat(m.total_revenue)) ?? [],
  };

  const productCategories = {
    labels: data?.productRevenue?.map(p => p.product_name) ?? [],
    data:   data?.productRevenue?.map(p => parseFloat(p.total_revenue)) ?? [],
  };

  // ── Table data ─────────────────────────────────────────────────────────────
  const transactionColumns = [
    { key: 'txId',          label: 'Transaction Id' },
    { key: 'customerName',  label: 'Customer Name' },
    { key: 'amount',        label: 'Amount' },
    { key: 'status',        label: 'Status' },
    { key: 'paymentMethod', label: 'Payment Method' },
    { key: 'createdAt',     label: 'Date' },
  ];

  const transactionData = data?.recentTransactions?.map(t => ({
    txId:          `TX-${t.id.substring(0, 8).toUpperCase()}`,
    customerName:  t.customerName,
    amount:        fmt(t.amount),
    status:        statusLabel(t.status),
    paymentMethod: paymentLabel(t.paymentMethod),
    createdAt:     new Date(t.createdAt).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: '2-digit',
    }),
  })) ?? [];

  const summary = data?.summary ?? null;
  const growth  = calcGrowth(summary);

  return {
    loading,
    error,
    refreshing,
    refreshViews,
    summary,
    growth,
    salesReport,
    productCategories,
    transactionColumns,
    transactionData,
    kpi: {
      revenueThisMonth: fmt(summary?.revenue_this_month),
      totalRevenue:     fmt(summary?.total_revenue),
      pendingCount:     summary?.pending   ?? 0,
      completedCount:   summary?.completed ?? 0,
    },
  };
}
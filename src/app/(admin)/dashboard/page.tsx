"use client";

import { useDashboard } from './hooks/useDashboard';
import SummaryCard from '@/components/ui/SummaryCard';
import BarChart from '@/components/ui/BarChart';
import PieChart from '@/components/ui/PieChart';
import DataGrid from '@/components/ui/DataGrid';
import SkeletonCard from '@/components/ui/SkeletonCard';
import SkeletonChart from '@/components/ui/SkeletonChart';

export default function Dashboard() {
  const {
    loading,
    error,
    refreshing,
    refreshViews,
    growth,
    salesReport,
    productCategories,
    transactionColumns,
    transactionData,
    kpi,
  } = useDashboard();

  return (
    <main>
      <div className="p-4 md:p-6 bg-gray-50 min-h-screen">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
            <p className="text-xs text-gray-400 mt-0.5 uppercase tracking-widest font-semibold">
              Materialized Views · Redis Cache · Time-Series
            </p>
          </div>
          <button
            onClick={refreshViews}
            disabled={refreshing || loading}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
          >
            <i className={`fas fa-sync-alt text-xs ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh Views'}
          </button>
        </div>

        {/* ── Error banner ───────────────────────────────────────────────── */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-r-lg text-sm font-mono">
            ⚠️ {error}
          </div>
        )}

        {/* ── KPI Cards ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <SummaryCard
                variant={`${growth.up ? 'success' : 'danger'}`}
                title="Revenue This Month"
                summary={kpi.revenueThisMonth}
                description={`${growth.up ? '↑' : '↓'} ${growth.pct}% vs last month`}
              />
              <SummaryCard
                variant="warning"
                title="Pending Orders"
                summary={String(kpi.pendingCount)}
                description="Awaiting confirmation"
              />
              <SummaryCard
                variant="primary"
                title="Completed Orders"
                summary={String(kpi.completedCount)}
                description="All time"
              />
            </>
          )}
        </div>

        {/* ── Charts ─────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {loading ? (
            <>
              <SkeletonChart />
              <SkeletonChart />
            </>
          ) : (
            <>
              <div className="bg-white p-4 rounded-xl shadow-sm">
                <BarChart
                  variant="primary"
                  title="Monthly Revenue (Completed)"
                  labels={salesReport.labels}
                  data={salesReport.data}
                />
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm">
                <PieChart
                  title="Revenue by Product"
                  labels={productCategories.labels}
                  data={productCategories.data}
                />
              </div>
            </>
          )}
        </div>

        {/* ── Recent Transactions ────────────────────────────────────────── */}
        <div className="w-full overflow-hidden bg-white rounded-xl shadow-sm">
          {loading ? (
            <div className="p-6 animate-pulse space-y-3">
              <div className="h-5 bg-gray-200 rounded w-1/4" />
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-100 rounded" />
              ))}
            </div>
          ) : (
            <DataGrid
              title="Transaksi Terbaru"
              columns={transactionColumns}
              data={transactionData}
            />
          )}
        </div>

      </div>
    </main>
  );
}

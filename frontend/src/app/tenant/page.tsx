'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AutoRefreshHeader,
  formatDateTimeID,
  formatRupiah,
  MetricCard,
  OrderStatusBadge,
} from '@/components/dashboard/DashboardComponents';
import { MOCK_TENANT_DASHBOARD } from '@/components/dashboard/mocks/dashboardMocks';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import type { TenantDashboardSummary } from '@/types/api';

export default function TenantDashboardPage() {
  const [summary, setSummary] = useState<TenantDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      // Simulasi fetch API GET /api/dashboard/tenant (siap diganti apiFetch oleh Person 1)
      await new Promise((resolve) => setTimeout(resolve, 250));
      setSummary({
        ...MOCK_TENANT_DASHBOARD,
        generatedAt: new Date().toISOString(),
      });
    } catch {
      setErrorMessage('Gagal memuat ringkasan dashboard tenant.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        await new Promise((resolve) => setTimeout(resolve, 250));
        if (!active) return;
        setSummary({
          ...MOCK_TENANT_DASHBOARD,
          generatedAt: new Date().toISOString(),
        });
        setErrorMessage(null);
      } catch {
        if (active) {
          setErrorMessage('Gagal memuat ringkasan dashboard tenant.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAutoRefresh) return;
    const intervalId = setInterval(() => {
      void loadDashboard(true);
    }, 10000);
    return () => clearInterval(intervalId);
  }, [isAutoRefresh, loadDashboard]);

  if (isLoading) {
    return <LoadingState label="Memuat dashboard stand kantin..." />;
  }

  if (errorMessage) {
    return <ErrorBanner message={errorMessage} onRetry={() => void loadDashboard(false)} />;
  }

  if (!summary) {
    return (
      <EmptyState
        title="Data Dashboard Belum Tersedia"
        description="Belum ada transaksi tercatat untuk stand ini."
      />
    );
  }

  return (
    <div className="space-y-6">
      <AutoRefreshHeader
        title={`Dashboard — ${summary.tenant.name}`}
        description={`Kode Stand ${summary.tenant.boothCode} • Ringkasan seluruh pesanan dan penjualan menu`}
        lastUpdated={formatDateTimeID(summary.generatedAt)}
        isAutoRefresh={isAutoRefresh}
        onToggleAutoRefresh={() => setIsAutoRefresh((prev) => !prev)}
        onManualRefresh={() => void loadDashboard(true)}
        isRefreshing={isRefreshing}
      />

      {/* Kartu Ringkasan Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Status Operasional"
          value={summary.tenant.isOpen && summary.tenant.isActive ? 'BUKA' : 'TUTUP'}
          subtitle={
            summary.tenant.isActive
              ? 'Stand aktif di sistem Kanpus'
              : 'Dinonaktifkan oleh Admin'
          }
          accent={summary.tenant.isOpen && summary.tenant.isActive ? 'green' : 'slate'}
        />
        <MetricCard
          title="Total Pesanan"
          value={summary.totalOrders}
          subtitle="Seluruh riwayat pesanan masuk"
          accent="blue"
        />
        <MetricCard
          title="Pendapatan Selesai"
          value={formatRupiah(summary.completedRevenue)}
          subtitle="Dari pesanan berstatus Selesai"
          accent="yellow"
        />
        <MetricCard
          title="Rating Rata-Rata"
          value={summary.averageRating !== null ? `${summary.averageRating.toFixed(1)} / 5.0` : '-'}
          subtitle="Berdasarkan ulasan pelanggan"
          accent="green"
        />
      </div>

      {/* Ringkasan per Status & per Kategori */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Ringkasan Berdasarkan Status</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Agregasi seluruh pesanan stand di semua halaman
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Status Pesanan</th>
                  <th className="py-2.5 px-3 text-right">Jumlah</th>
                  <th className="py-2.5 pl-3 text-right">Total Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.byStatus.map((row) => (
                  <tr key={row.status} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <OrderStatusBadge status={row.status} />
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                      {row.count}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-600">
                      {formatRupiah(row.totalRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Penjualan Berdasarkan Kategori</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Jumlah porsi terjual dan pendapatan tiap kategori menu
          </p>

          {summary.byCategory.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Belum Ada Penjualan Kategori"
                description="Data penjualan per kategori akan muncul setelah pesanan selesai."
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2.5 pr-3">Kategori Menu</th>
                    <th className="py-2.5 px-3 text-right">Porsi Terjual</th>
                    <th className="py-2.5 pl-3 text-right">Pendapatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.byCategory.map((cat) => (
                    <tr key={cat.categoryId} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-medium text-slate-800">
                        {cat.categoryName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                        {cat.itemsSold} porsi
                      </td>
                      <td className="py-2.5 pl-3 text-right font-medium text-kanpus-navy">
                        {formatRupiah(cat.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
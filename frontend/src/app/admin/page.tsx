'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AutoRefreshHeader,
  formatDateTimeID,
  formatRupiah,
  MetricCard,
  OrderStatusBadge,
} from '@/components/dashboard/DashboardComponents';
import { MOCK_ADMIN_DASHBOARD } from '@/components/dashboard/mocks/dashboardMocks';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import type { AdminDashboardSummary } from '@/types/api';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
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
      // Simulasi fetch API GET /api/dashboard/admin (siap diganti apiFetch oleh Person 1)
      await new Promise((resolve) => setTimeout(resolve, 250));
      setSummary({
        ...MOCK_ADMIN_DASHBOARD,
        generatedAt: new Date().toISOString(),
      });
    } catch {
      setErrorMessage('Gagal memuat data dashboard dan laporan admin.');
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
          ...MOCK_ADMIN_DASHBOARD,
          generatedAt: new Date().toISOString(),
        });
        setErrorMessage(null);
      } catch {
        if (active) {
          setErrorMessage('Gagal memuat data dashboard dan laporan admin.');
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
    return <LoadingState label="Memuat laporan pusat kantin ITS..." />;
  }

  if (errorMessage) {
    return <ErrorBanner message={errorMessage} onRetry={() => void loadDashboard(false)} />;
  }

  if (!summary) {
    return (
      <EmptyState
        title="Data Laporan Belum Tersedia"
        description="Belum ada transaksi tercatat di sistem Kanpus ITS."
      />
    );
  }

  return (
    <div className="space-y-6">
      <AutoRefreshHeader
        title="Dashboard & Laporan Pusat Kantin"
        description="Pemantauan real-time seluruh transaksi, kategori menu, dan performa stand di Kanpus ITS"
        lastUpdated={formatDateTimeID(summary.generatedAt)}
        isAutoRefresh={isAutoRefresh}
        onToggleAutoRefresh={() => setIsAutoRefresh((prev) => !prev)}
        onManualRefresh={() => void loadDashboard(true)}
        isRefreshing={isRefreshing}
      />

      {/* 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Seluruh Pesanan"
          value={summary.totalOrders}
          subtitle="Akumulasi semua stand"
          accent="blue"
        />
        <MetricCard
          title="Total Omzet Selesai"
          value={formatRupiah(summary.completedRevenue)}
          subtitle="Dari transaksi berstatus Selesai"
          accent="yellow"
        />
        <MetricCard
          title="Stand Buka Saat Ini"
          value={`${summary.openTenants} / ${summary.totalTenants}`}
          subtitle="Stand aktif & menerima pesanan"
          accent="green"
        />
        <MetricCard
          title="Rata-Rata per Stand"
          value={
            summary.totalTenants > 0
              ? formatRupiah(Math.round(summary.completedRevenue / summary.totalTenants))
              : 'Rp 0'
          }
          subtitle="Omzet selesai dibagi jumlah stand"
          accent="slate"
        />
      </div>

      {/* Ringkasan per Status & per Kategori */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Laporan Berdasarkan Status Pesanan</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribusi keseluruhan pesanan lintas semua halaman
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Jumlah Pesanan</th>
                  <th className="py-2.5 pl-3 text-right">Total Nominal</th>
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
          <h2 className="text-base font-bold text-slate-900">Laporan Penjualan per Kategori</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Rekapitulasi porsi terjual berdasarkan kategori utama menu
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Kategori</th>
                  <th className="py-2.5 px-3 text-right">Porsi Terjual</th>
                  <th className="py-2.5 pl-3 text-right">Pendapatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.byCategory.map((cat) => (
                  <tr key={cat.categoryId} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{cat.categoryName}</td>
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
        </section>
      </div>

      {/* Laporan Performa Tiap Stand (Tenant) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Laporan Pendapatan per Stand (Tenant)</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Perbandingan volume pesanan dan pendapatan selesai setiap stand kantin
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-3">Kode</th>
                <th className="py-2.5 px-3">Nama Stand</th>
                <th className="py-2.5 px-3 text-right">Jumlah Pesanan</th>
                <th className="py-2.5 pl-3 text-right">Omzet Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.byTenant.map((t) => (
                <tr key={t.tenantId} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 font-mono text-xs font-bold text-kanpus-blue">
                    {t.boothCode}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{t.tenantName}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                    {t.orderCount} pesanan
                  </td>
                  <td className="py-2.5 pl-3 text-right font-bold text-emerald-700">
                    {formatRupiah(t.completedRevenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
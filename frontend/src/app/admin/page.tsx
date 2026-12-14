'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AutoRefreshHeader,
  formatDateTimeID,
  formatRupiah,
  MetricCard,
  ORDER_STATUS_LABELS,
  OrderStatusBadge,
} from '@/components/dashboard/DashboardComponents';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, dashboardApi, tenantsApi } from '@/lib/api';
import type { AdminDashboardSummary, OrderStatus, TenantDto } from '@/types/api';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [tenantFilter, setTenantFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const data = await dashboardApi.admin({
          status: statusFilter || undefined,
          tenantId: tenantFilter || undefined,
        });
        setSummary(data);
      } catch (err) {
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat data dashboard dan laporan admin.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [statusFilter, tenantFilter]
  );

  useEffect(() => {
    let active = true;

    async function loadTenants() {
      try {
        const res = await tenantsApi.list({
          limit: 50,
          sortBy: 'boothCode',
          sortOrder: 'asc',
        });
        if (active) {
          setTenants(res.data);
        }
      } catch {
        // Dropdown stand opsional; biarkan tetap kosong jika gagal
      }
    }

    void loadTenants();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const data = await dashboardApi.admin({
          status: statusFilter || undefined,
          tenantId: tenantFilter || undefined,
        });
        if (!active) return;
        setSummary(data);
        setErrorMessage(null);
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat data dashboard dan laporan admin.'
          );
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
  }, [statusFilter, tenantFilter]);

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

      {/* Filter Agregat Dashboard */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Filter Agregasi:
        </span>
        <select
          aria-label="Filter status dashboard"
          value={statusFilter}
          onChange={(e) => {
            setIsLoading(true);
            setStatusFilter(e.target.value as OrderStatus | '');
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="">Semua Status</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter stan dashboard"
          value={tenantFilter}
          onChange={(e) => {
            setIsLoading(true);
            setTenantFilter(e.target.value);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="">Semua Stand</option>
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.boothCode} — {t.name}
            </option>
          ))}
        </select>

        {(statusFilter || tenantFilter) && (
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setStatusFilter('');
              setTenantFilter('');
            }}
            className="text-xs font-semibold text-kanpus-blue hover:underline cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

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
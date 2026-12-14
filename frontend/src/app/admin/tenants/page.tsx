'use client';

import { useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, tenantsApi } from '@/lib/api';
import type { TenantDto } from '@/types/api';

export default function AdminTenantsPage() {
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadTenants() {
      try {
        const res = await tenantsApi.list({
          search: search.trim() || undefined,
          isActive:
            statusFilter === 'ACTIVE'
              ? true
              : statusFilter === 'INACTIVE'
                ? false
                : undefined,
          sortBy: 'boothCode',
          sortOrder: 'asc',
          page: 1,
          limit: 50,
        });
        if (active) {
          setTenants(res.data);
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat daftar stand kantin.'
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadTenants();

    return () => {
      active = false;
    };
  }, [search, statusFilter, reloadTick]);

  const handleToggleActive = async (tenant: TenantDto) => {
    setErrorMessage(null);
    setFeedbackMessage(null);
    setBusyTenantId(tenant.id);

    try {
      const updated = await tenantsApi.updateByAdmin(tenant.id, {
        isActive: !tenant.isActive,
      });
      setTenants((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setFeedbackMessage(
        updated.isActive
          ? `Stand "${updated.name}" (${updated.boothCode}) berhasil diaktifkan kembali.`
          : `Stand "${updated.name}" (${updated.boothCode}) dinonaktifkan dan tidak dapat menerima pesanan.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengubah status aktif stand.'
      );
    } finally {
      setBusyTenantId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">
          Manajemen Stand Kantin (Tenant)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola status aktif stand kantin di Kanpus ITS serta pantau status buka/tutupnya.
        </p>
      </div>

      {errorMessage ? (
        <ErrorBanner
          message={errorMessage}
          onRetry={() => {
            setIsLoading(true);
            setErrorMessage(null);
            setReloadTick((t) => t + 1);
          }}
        />
      ) : null}

      {feedbackMessage ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800"
        >
          {feedbackMessage}
        </div>
      ) : null}

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setIsLoading(true);
            setSearch(e.target.value);
          }}
          placeholder="Cari nama stand atau kode booth (misal: Stand A-01)..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setIsLoading(true);
            setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE');
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="ALL">Semua Status Akun</option>
          <option value="ACTIVE">Stand Aktif</option>
          <option value="INACTIVE">Stand Nonaktif</option>
        </select>
      </div>

      {/* Daftar Stand */}
      {isLoading ? (
        <LoadingState label="Memuat daftar stand kantin..." />
      ) : tenants.length === 0 ? (
        <EmptyState
          title="Stand Tidak Ditemukan"
          description="Tidak ada data stand yang sesuai dengan kata kunci pencarian."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tenants.map((tenant) => {
            const isBusy = busyTenantId === tenant.id;
            return (
              <article
                key={tenant.id}
                className={`rounded-xl border p-5 shadow-xs transition ${
                  tenant.isActive
                    ? 'border-slate-200 bg-white'
                    : 'border-slate-200 bg-slate-100/90 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-kanpus-navy px-2 py-0.5 font-mono text-xs font-bold text-white">
                        {tenant.boothCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          tenant.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {tenant.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          tenant.isOpen && tenant.isActive
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {tenant.isOpen && tenant.isActive ? 'Sedang Buka' : 'Tutup'}
                      </span>
                    </div>

                    <h2 className="mt-2 text-base font-bold text-slate-900">{tenant.name}</h2>
                    {tenant.description ? (
                      <p className="mt-1 text-xs text-slate-600">{tenant.description}</p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs">
                  <span className="text-slate-500">
                    Rating:{' '}
                    <strong className="text-slate-800">
                      {tenant.averageRating !== null ? `${tenant.averageRating.toFixed(1)} ★` : '-'}
                    </strong>{' '}
                    ({tenant.reviewCount} ulasan)
                  </span>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleActive(tenant)}
                    className={`rounded-lg px-3.5 py-1.5 font-semibold text-white transition disabled:opacity-60 cursor-pointer ${
                      tenant.isActive
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    {isBusy
                      ? 'Memproses...'
                      : tenant.isActive
                        ? 'Nonaktifkan Stand'
                        : 'Aktifkan Stand'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
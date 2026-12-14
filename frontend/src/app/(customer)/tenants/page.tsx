'use client';

import { useEffect, useState } from 'react';
import { TenantCard } from '@/components/customer/TenantCard';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, tenantsApi } from '@/lib/api';
import type { PaginationMeta, TenantDto } from '@/types/api';

const PAGE_LIMIT = 9;

export default function TenantsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [page, setPage] = useState(1);

  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadTenants() {
      try {
        const res = await tenantsApi.list({
          search: searchQuery.trim() || undefined,
          isActive: onlyOpen ? true : undefined,
          isOpen: onlyOpen ? true : undefined,
          sortBy: 'boothCode',
          sortOrder: 'asc',
          page,
          limit: PAGE_LIMIT,
        });
        if (active) {
          setTenants(res.data);
          setMeta(res.meta);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat daftar tenant dari server.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadTenants();

    return () => {
      active = false;
    };
  }, [searchQuery, onlyOpen, page, reloadTick]);

  function handleSearchChange(value: string) {
    setLoading(true);
    setPage(1);
    setSearchQuery(value);
  }

  function handleOnlyOpenChange(checked: boolean) {
    setLoading(true);
    setPage(1);
    setOnlyOpen(checked);
  }

  function handleReset() {
    setLoading(true);
    setSearchQuery('');
    setOnlyOpen(false);
    setPage(1);
  }

  function handleRetry() {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Search */}
      <section className="rounded-2xl bg-gradient-to-br from-kanpus-sky via-kanpus-ice to-white px-6 py-8 text-center shadow-sm border border-kanpus-sky/60">
        <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
          Daftar Tenant
        </h1>
        <p className="mt-1 text-sm text-black/80">
          Jelajahi berbagai stand makanan dan minuman di Kantin Pusat ITS.
        </p>

        <div className="mx-auto mt-5 flex max-w-lg items-center rounded-full bg-white px-4 py-2.5 shadow-sm border border-kanpus-sky/50 focus-within:ring-2 focus-within:ring-kanpus-blue">
          <svg
            className="mr-2.5 h-5 w-5 shrink-0 text-kanpus-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 5.64 5.64a7.5 7.5 0 0 0 11.01 11.01Z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari nama tenant atau kode booth..."
            className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Hapus pencarian"
              className="ml-2 text-xs font-semibold text-kanpus-muted hover:text-kanpus-navy cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </section>

      {/* Info Jumlah & Filter Buka */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-kanpus-muted">
          Menampilkan{' '}
          <span className="font-semibold text-kanpus-navy">
            {tenants.length}
          </span>{' '}
          dari{' '}
          <span className="font-semibold text-kanpus-navy">
            {meta?.total ?? tenants.length}
          </span>{' '}
          tenant
        </p>

        <label className="flex items-center gap-2 text-xs sm:text-sm text-kanpus-navy cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => handleOnlyOpenChange(e.target.checked)}
            className="h-4 w-4 rounded accent-kanpus-blue cursor-pointer"
          />
          Hanya yang sedang buka
        </label>
      </section>

      {/* Grid Tenant */}
      {loading ? (
        <LoadingState label="Memuat daftar tenant..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={handleRetry} />
      ) : tenants.length > 0 ? (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tenants.map((tenant) => (
              <TenantCard key={tenant.id} tenant={tenant} />
            ))}
          </section>

          {meta && meta.totalPages > 1 && (
            <section className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={!meta.hasPrevPage}
                onClick={() => {
                  setLoading(true);
                  setPage(page - 1);
                }}
                className="rounded-full border border-kanpus-sky/60 bg-white px-4 py-1.5 text-xs font-semibold text-kanpus-navy transition hover:bg-kanpus-ice disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                ← Sebelumnya
              </button>
              <span className="text-xs font-semibold text-kanpus-muted">
                Halaman {meta.page} / {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={!meta.hasNextPage}
                onClick={() => {
                  setLoading(true);
                  setPage(page + 1);
                }}
                className="rounded-full border border-kanpus-sky/60 bg-white px-4 py-1.5 text-xs font-semibold text-kanpus-navy transition hover:bg-kanpus-ice disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Berikutnya →
              </button>
            </section>
          )}
        </>
      ) : (
        <EmptyState
          title="Tenant tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau matikan filter status buka."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="rounded-full bg-kanpus-yellow px-5 py-2 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95 cursor-pointer"
            >
              Reset Filter
            </button>
          }
        />
      )}
    </div>
  );
}
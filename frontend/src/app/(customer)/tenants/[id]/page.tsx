'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MenuCard } from '@/components/customer/MenuCard';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, menusApi, tenantsApi } from '@/lib/api';
import type { MenuItemDto, TenantDto } from '@/types/api';

function TenantDetailContent() {
  const params = useParams<{ id: string }>();

  const [tenant, setTenant] = useState<TenantDto | null>(null);
  const [menus, setMenus] = useState<MenuItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [searchMenu, setSearchMenu] = useState('');

  useEffect(() => {
    let active = true;

    async function loadTenantDetail() {
      try {
        const [tenantData, menusRes] = await Promise.all([
          tenantsApi.getById(params.id),
          menusApi.list({
            tenantId: params.id,
            limit: 50,
            sortBy: 'name',
            sortOrder: 'asc',
          }),
        ]);
        if (active) {
          setTenant(tenantData);
          setMenus(menusRes.data);
          setNotFound(false);
          setError(null);
        }
      } catch (err) {
        if (active) {
          if (err instanceof ApiError && err.status === 404) {
            setNotFound(true);
            setError(null);
          } else {
            setError(
              err instanceof ApiError
                ? err.message
                : 'Gagal memuat detail tenant dari server.'
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadTenantDetail();

    return () => {
      active = false;
    };
  }, [params.id, reloadTick]);

  const tenantMenus = useMemo(() => {
    const q = searchMenu.trim().toLowerCase();
    if (!q) return menus;
    return menus.filter(
      (menu) =>
        menu.name.toLowerCase().includes(q) ||
        menu.description?.toLowerCase().includes(q) ||
        menu.category.name.toLowerCase().includes(q)
    );
  }, [menus, searchMenu]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setReloadTick((prev) => prev + 1);
  }

  if (loading) {
    return <LoadingState label="Memuat detail tenant..." />;
  }

  if (error) {
    return (
      <div className="space-y-4 pb-12">
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-kanpus-blue hover:underline"
        >
          ← Kembali ke Daftar Tenant
        </Link>
        <ErrorBanner message={error} onRetry={handleRetry} />
      </div>
    );
  }

  if (notFound || !tenant) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-2xl font-bold text-kanpus-navy">
          Tenant tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-kanpus-muted">
          Tenant yang kamu cari tidak tersedia atau URL-nya salah.
        </p>
        <Link
          href="/tenants"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95"
        >
          ← Kembali ke Daftar Tenant
        </Link>
      </div>
    );
  }

  const isOpenNow = tenant.isActive && tenant.isOpen;

  return (
    <div className="space-y-8 pb-12">
      {/* Tombol Kembali */}
      <div>
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-kanpus-blue hover:underline"
        >
          ← Kembali ke Daftar Tenant
        </Link>
      </div>

      {/* Header Info Tenant */}
      <section className="overflow-hidden rounded-2xl bg-white p-5 sm:p-6 shadow-sm border border-kanpus-sky/40">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
          {/* Foto Tenant */}
          <div className="relative aspect-[4/3] w-full sm:w-56 shrink-0 overflow-hidden rounded-xl bg-kanpus-ice">
            {tenant.imageUrl ? (
              <img
                src={tenant.imageUrl}
                alt={tenant.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-kanpus-blue/50">
                <svg
                  className="h-12 w-12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 9.75 4.5 4.5h15L21 9.75M3 9.75v.75a2.25 2.25 0 0 0 4.5 0v-.75m-4.5 0h4.5m0 0v.75a2.25 2.25 0 0 0 4.5 0v-.75m-4.5 0h4.5m0 0v.75a2.25 2.25 0 0 0 4.5 0v-.75m-4.5 0h4.5m0 0v.75a2.25 2.25 0 0 0 4.5 0v-.75M4.5 12.75V19.5h15v-6.75M9.75 19.5v-4.5h4.5v4.5"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Info Tenant */}
          <div className="flex flex-1 flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
                  {tenant.name}
                </h1>
                <span className="rounded-full bg-kanpus-ice px-3 py-0.5 text-xs font-semibold text-kanpus-navy">
                  {tenant.boothCode}
                </span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    isOpenNow
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {isOpenNow ? 'Buka' : 'Tutup'}
                </span>
              </div>

              {tenant.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-kanpus-muted">
                  {tenant.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-kanpus-muted">
              <span>
                Total Menu:{' '}
                <span className="font-bold text-kanpus-navy">
                  {menus.length}
                </span>
              </span>
              <span className="font-semibold text-amber-500">
                ★ {tenant.averageRating !== null ? tenant.averageRating.toFixed(1) : 'Baru'}
              </span>
              <span>({tenant.reviewCount} ulasan)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Banner jika tenant sedang tutup */}
      {!isOpenNow && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800">
          <span className="text-base leading-none">🔒</span>
          <div>
            <p className="font-semibold">
              {!tenant.isActive ? 'Tenant sedang dinonaktifkan' : 'Tenant ini sedang tutup'}
            </p>
            <p className="mt-0.5 text-xs text-rose-700">
              Kamu tetap bisa melihat daftar menu yang tersedia, tetapi pemesanan
              belum dapat dilakukan saat ini.
            </p>
          </div>
        </div>
      )}

      {/* Daftar Menu Tenant */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-kanpus-navy">
            Menu dari {tenant.name}
          </h2>

          <div className="flex w-full sm:w-72 items-center rounded-full bg-white px-4 py-2 shadow-sm border border-kanpus-sky/50 focus-within:ring-2 focus-within:ring-kanpus-blue">
            <input
              type="text"
              value={searchMenu}
              onChange={(e) => setSearchMenu(e.target.value)}
              placeholder="Cari menu di tenant ini..."
              className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
            />
            {searchMenu && (
              <button
                type="button"
                onClick={() => setSearchMenu('')}
                aria-label="Hapus pencarian"
                className="ml-2 text-xs font-semibold text-kanpus-muted hover:text-kanpus-navy cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {tenantMenus.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tenantMenus.map((menu) => (
              <MenuCard key={menu.id} menu={menu} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Belum ada menu yang sesuai"
            description={
              searchMenu
                ? 'Coba hapus kata kunci pencarian untuk melihat seluruh menu stan ini.'
                : 'Stan ini belum memiliki menu terdaftar.'
            }
          />
        )}
      </section>
    </div>
  );
}

export default function TenantDetailPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat detail tenant..." />}>
      <TenantDetailContent />
    </Suspense>
  );
}

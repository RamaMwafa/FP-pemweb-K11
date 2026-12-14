'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { useAuth } from '@/context/AuthContext';
import { tenantsApi } from '@/lib/api';

const TENANT_NAV_ITEMS = [
  { href: '/tenant', label: 'Dashboard Stand' },
  { href: '/tenant/orders', label: 'Antrean Pesanan' },
  { href: '/tenant/menus', label: 'Menu Saya' },
  { href: '/tenant/settings', label: 'Pengaturan Stand' },
];

export default function TenantLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isAuthenticated, loading } = useAuth();
  const [tenantHeader, setTenantHeader] = useState<{
    name: string;
    boothCode: string;
  } | null>(null);

  useEffect(() => {
    if (loading || !isAuthenticated || user?.role !== 'TENANT' || !user.tenantId) {
      return;
    }

    let active = true;

    async function fetchTenantHeader() {
      try {
        const tenant = await tenantsApi.getMe();
        if (active) {
          setTenantHeader({ name: tenant.name, boothCode: tenant.boothCode });
        }
      } catch {
        // Fallback ke nama user jika header stan gagal dimuat
      }
    }

    void fetchTenantHeader();

    return () => {
      active = false;
    };
  }, [loading, isAuthenticated, user]);

  const headerTitle = tenantHeader
    ? `${tenantHeader.name} (${tenantHeader.boothCode})`
    : (user?.name ?? 'Stan Saya');

  let content: ReactNode;
  if (loading) {
    content = <LoadingState label="Memeriksa sesi akun..." />;
  } else if (!isAuthenticated || !user) {
    content = (
      <div className="space-y-4">
        <ErrorBanner message="Silakan login dengan akun Pemilik Stan untuk mengakses Panel Tenant." />
        <Link
          href="/login"
          className="inline-flex rounded-lg bg-kanpus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-kanpus-navy"
        >
          Ke Halaman Login →
        </Link>
      </div>
    );
  } else if (user.role !== 'TENANT' || !user.tenantId) {
    content = (
      <div className="space-y-4">
        <ErrorBanner message="Akses ditolak. Halaman ini khusus untuk akun Pemilik Stan (TENANT)." />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex rounded-lg bg-kanpus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-kanpus-navy"
          >
            ← Kembali ke Beranda
          </Link>
          {user.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Ke Panel Admin →
            </Link>
          )}
        </div>
      </div>
    );
  } else {
    content = children;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-kanpus-blue px-2.5 py-1 text-xs font-bold text-white">
              PANEL TENANT
            </span>
            <span className="text-sm font-semibold text-slate-700">
              {headerTitle}
            </span>
          </div>

          <nav aria-label="Navigasi Tenant" className="flex flex-wrap gap-1.5">
            {TENANT_NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-kanpus-blue text-white shadow-xs'
                      : 'text-slate-600 hover:bg-kanpus-ice hover:text-kanpus-navy'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              ← Ke Beranda
            </Link>
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6">{content}</main>
    </div>
  );
}
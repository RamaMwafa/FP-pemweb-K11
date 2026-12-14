'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { useAuth } from '@/context/AuthContext';

const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard & Laporan' },
  { href: '/admin/orders', label: 'Semua Pesanan' },
  { href: '/admin/tenants', label: 'Manajemen Stand' },
  { href: '/admin/users', label: 'Manajemen Pengguna' },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isAuthenticated, loading } = useAuth();

  let content: ReactNode;
  if (loading) {
    content = <LoadingState label="Memeriksa sesi akun..." />;
  } else if (!isAuthenticated || !user) {
    content = (
      <div className="space-y-4">
        <ErrorBanner message="Silakan login dengan akun Admin Kantin untuk mengakses Panel Admin." />
        <Link
          href="/login"
          className="inline-flex rounded-lg bg-kanpus-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Ke Halaman Login →
        </Link>
      </div>
    );
  } else if (user.role !== 'ADMIN') {
    content = (
      <div className="space-y-4">
        <ErrorBanner message="Akses ditolak. Halaman ini khusus untuk Admin Kantin (ADMIN)." />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex rounded-lg bg-kanpus-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            ← Kembali ke Beranda
          </Link>
          {user.role === 'TENANT' && (
            <Link
              href="/tenant"
              className="inline-flex rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Ke Panel Tenant →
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
            <span className="rounded-md bg-kanpus-navy px-2.5 py-1 text-xs font-bold text-white">
              ADMIN KANTIN
            </span>
            <span className="text-sm font-semibold text-slate-700">
              Pusat Pengelolaan Kanpus ITS
            </span>
          </div>

          <nav aria-label="Navigasi Admin" className="flex flex-wrap gap-1.5">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-kanpus-navy text-white shadow-xs'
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
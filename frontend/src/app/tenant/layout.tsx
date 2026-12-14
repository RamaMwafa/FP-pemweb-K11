'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';

const TENANT_NAV_ITEMS = [
  { href: '/tenant', label: 'Dashboard Stand' },
  { href: '/tenant/orders', label: 'Antrean Pesanan' },
  { href: '/tenant/menus', label: 'Menu Saya' },
  { href: '/tenant/settings', label: 'Pengaturan Stand' },
];

export default function TenantLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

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
              Warung Bu Susi (K-01)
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
              href="/admin"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              Ke Panel Admin →
            </Link>
          </nav>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
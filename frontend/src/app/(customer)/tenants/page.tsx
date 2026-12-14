'use client';

import { useMemo, useState } from "react";
import { TenantCard } from "@/components/customer/TenantCard";
import { MOCK_TENANTS } from "@/lib/mockCustomer";

export default function TenantsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [onlyOpen, setOnlyOpen] = useState(false);

    const filteredTenants = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        return MOCK_TENANTS.filter((tenant) => {
            const matchQuery = !q || tenant.name.toLowerCase().includes(q) || 
            tenant.description?.toLowerCase().includes(q);
            const matchOpen = !onlyOpen || tenant.isOpen;
            return matchQuery && matchOpen;
        })
    }, [searchQuery, onlyOpen]);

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
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama tenant..."
            className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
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
            {filteredTenants.length}
          </span>{' '}
          tenant
        </p>

        <label className="flex items-center gap-2 text-xs sm:text-sm text-kanpus-navy cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
            className="h-4 w-4 rounded accent-kanpus-blue cursor-pointer"
          />
          Hanya yang sedang buka
        </label>
      </section>

      {/* Grid Tenant */}
      {filteredTenants.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTenants.map((tenant) => (
            <TenantCard key={tenant.id} tenant={tenant} />
          ))}
        </section>
      ) : (
        <section className="rounded-2xl bg-white px-6 py-12 text-center shadow-sm border border-kanpus-sky/40">
          <p className="text-base font-semibold text-kanpus-navy">
            Tenant tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-kanpus-muted">
            Coba ubah kata kunci pencarian atau matikan filter status buka.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setOnlyOpen(false);
            }}
            className="mt-4 rounded-full bg-kanpus-yellow px-5 py-2 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95 cursor-pointer"
          >
            Reset Filter
          </button>
        </section>
      )}
    </div>
  );
}
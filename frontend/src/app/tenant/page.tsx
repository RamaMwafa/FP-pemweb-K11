'use client';

import { useMemo, useState } from 'react';
import { MOCK_TENANTS } from '@/components/dashboard/mocks/dashboardMocks';
import { EmptyState } from '@/components/ui/StateViews';
import type { TenantDto } from '@/types/api';

export default function AdminTenantsPage() {
  const [tenants, setTenants] = useState<TenantDto[]>(MOCK_TENANTS);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.boothCode.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && t.isActive) ||
        (statusFilter === 'INACTIVE' && !t.isActive);
      return matchSearch && matchStatus;
    });
  }, [tenants, search, statusFilter]);

  const handleToggleActive = (tenant: TenantDto) => {
    const nextActive = !tenant.isActive;
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              isActive: nextActive,
              isOpen: nextActive ? t.isOpen : false,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
    setFeedbackMessage(
      nextActive
        ? `Stand "${tenant.name}" (${tenant.boothCode}) berhasil diaktifkan kembali.`
        : `Stand "${tenant.name}" (${tenant.boothCode}) dinonaktifkan dan tidak dapat menerima pesanan.`
    );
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
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama stand atau kode booth (misal: K-01)..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="ALL">Semua Status Akun</option>
          <option value="ACTIVE">Stand Aktif</option>
          <option value="INACTIVE">Stand Nonaktif</option>
        </select>
      </div>

      {/* Daftar Stand */}
      {filteredTenants.length === 0 ? (
        <EmptyState
          title="Stand Tidak Ditemukan"
          description="Tidak ada data stand yang sesuai dengan kata kunci pencarian."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTenants.map((tenant) => (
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
                  onClick={() => handleToggleActive(tenant)}
                  className={`rounded-lg px-3.5 py-1.5 font-semibold text-white transition ${
                    tenant.isActive
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {tenant.isActive ? 'Nonaktifkan Stand' : 'Aktifkan Stand'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
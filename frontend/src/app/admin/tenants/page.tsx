'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, tenantsApi, usersApi } from '@/lib/api';
import type { TenantDto, UserDto } from '@/types/api';

export default function AdminTenantsPage() {
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [owners, setOwners] = useState<UserDto[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [ownerId, setOwnerId] = useState('');
  const [newName, setNewName] = useState('');
  const [newBoothCode, setNewBoothCode] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadEligibleOwners() {
      try {
        const res = await usersApi.list({ isActive: true, limit: 100 });
        if (!active) return;
        const eligible = res.data.filter(
          (u) => u.role !== 'ADMIN' && u.tenant === null
        );
        setOwners(eligible);
        setOwnerId((prev) => prev || eligible[0]?.id || '');
      } catch {
        // Dropdown pemilik opsional jika gagal dimuat
      }
    }

    void loadEligibleOwners();

    return () => {
      active = false;
    };
  }, [reloadTick]);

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

  const openCreateForm = () => {
    setErrorMessage(null);
    setFeedbackMessage(null);
    setOwnerId((prev) => prev || owners[0]?.id || '');
    setNewName('');
    setNewBoothCode('');
    setNewDescription('');
    setNewImageUrl('');
    setIsCreateOpen(true);
  };

  const handleCreateTenant = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFeedbackMessage(null);

    if (!ownerId || !newName.trim() || !newBoothCode.trim()) {
      setErrorMessage('Pemilik stan, nama stan, dan kode booth wajib diisi.');
      return;
    }

    setIsCreating(true);
    try {
      const created = await tenantsApi.create({
        ownerId,
        name: newName.trim(),
        boothCode: newBoothCode.trim().toUpperCase(),
        ...(newDescription.trim()
          ? { description: newDescription.trim() }
          : {}),
        ...(newImageUrl.trim() ? { imageUrl: newImageUrl.trim() } : {}),
      });
      setTenants((prev) => [created, ...prev]);
      const remainingOwners = owners.filter((u) => u.id !== ownerId);
      setOwners(remainingOwners);
      setOwnerId(remainingOwners[0]?.id ?? '');
      setIsCreateOpen(false);
      setFeedbackMessage(
        `Stand baru "${created.name}" (${created.boothCode}) berhasil didaftarkan.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Gagal mendaftarkan stand baru.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">
            Manajemen Stand Kantin (Tenant)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola status aktif stand kantin di Kanpus ITS serta pantau status buka/tutupnya.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="self-start rounded-lg bg-kanpus-blue px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-kanpus-navy cursor-pointer"
        >
          + Tambah Stand Baru
        </button>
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

      {isCreateOpen ? (
        <form
          onSubmit={handleCreateTenant}
          className="space-y-4 rounded-xl border border-kanpus-sky bg-kanpus-ice/60 p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-kanpus-navy">
              Daftarkan Stand Kantin Baru
            </h2>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Tutup ✕
            </button>
          </div>

          {owners.length === 0 ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Belum ada akun pengguna aktif tanpa stan. Minta pemilik stan mendaftar akun terlebih dahulu, lalu tetapkan sebagai pemilik di sini.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="tenant-owner" className="block text-xs font-semibold text-slate-700">
                  Akun Pemilik Stan *
                </label>
                <select
                  id="tenant-owner"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
                >
                  {owners.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email}) — {u.role}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-tenant-name" className="block text-xs font-semibold text-slate-700">
                  Nama Stand *
                </label>
                <input
                  id="new-tenant-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Warung Soto Cak Har"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-booth-code" className="block text-xs font-semibold text-slate-700">
                  Kode Booth *
                </label>
                <input
                  id="new-booth-code"
                  type="text"
                  value={newBoothCode}
                  onChange={(e) => setNewBoothCode(e.target.value)}
                  placeholder="Contoh: Stand C-01"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-tenant-desc" className="block text-xs font-semibold text-slate-700">
                  Deskripsi Singkat (Opsional)
                </label>
                <input
                  id="new-tenant-desc"
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Spesialis soto ayam dan menu harian"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-tenant-image" className="block text-xs font-semibold text-slate-700">
                  URL Gambar Stand (Opsional)
                </label>
                <input
                  id="new-tenant-image"
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://example.com/stand.jpg"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isCreating}
              onClick={() => setIsCreateOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Batal
            </button>
            {owners.length > 0 && (
              <button
                type="submit"
                disabled={isCreating}
                className="rounded-lg bg-kanpus-blue px-5 py-2 text-xs font-semibold text-white hover:bg-kanpus-navy disabled:opacity-60 cursor-pointer"
              >
                {isCreating ? 'Menyimpan...' : 'Daftarkan Stand'}
              </button>
            )}
          </div>
        </form>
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
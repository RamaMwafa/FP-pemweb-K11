'use client';

import { useEffect, useState } from 'react';
import { formatDateTimeID, RoleBadge } from '@/components/dashboard/DashboardComponents';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, usersApi } from '@/lib/api';
import type { Role, UserDto } from '@/types/api';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const res = await usersApi.list({
          search: search.trim() || undefined,
          role: roleFilter || undefined,
          sortBy: 'createdAt',
          sortOrder: 'desc',
          page: 1,
          limit: 50,
        });
        if (active) {
          setUsers(res.data);
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat daftar pengguna.'
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadUsers();

    return () => {
      active = false;
    };
  }, [search, roleFilter, reloadTick]);

  const handleToggleUserActive = async (user: UserDto) => {
    setErrorMessage(null);
    setFeedbackMessage(null);
    setBusyUserId(user.id);

    try {
      const updated = await usersApi.update(user.id, {
        isActive: !user.isActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      setFeedbackMessage(
        `Status akun "${updated.name}" diubah menjadi ${updated.isActive ? 'Aktif' : 'Nonaktif'}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengubah status aktif akun.'
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const handleChangeRole = async (user: UserDto, nextRole: Role) => {
    if (user.role === nextRole) return;
    setErrorMessage(null);
    setFeedbackMessage(null);
    setBusyUserId(user.id);

    try {
      const updated = await usersApi.update(user.id, { role: nextRole });
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      setFeedbackMessage(`Role pengguna "${updated.name}" diperbarui menjadi ${updated.role}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengubah role pengguna.'
      );
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">
          Manajemen Pengguna & Hak Akses
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola akun mahasiswa, pemilik stand, dan admin kantin beserta status keaktifan akun.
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
          placeholder="Cari nama atau email pengguna..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        />
        <select
          value={roleFilter}
          onChange={(e) => {
            setIsLoading(true);
            setRoleFilter(e.target.value as Role | '');
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="">Semua Role</option>
          <option value="CUSTOMER">Customer (Pelanggan)</option>
          <option value="TENANT">Tenant (Pemilik Stand)</option>
          <option value="ADMIN">Admin Kantin</option>
        </select>
      </div>

      {/* Tabel Pengguna */}
      {isLoading ? (
        <LoadingState label="Memuat daftar pengguna..." />
      ) : users.length === 0 ? (
        <EmptyState
          title="Pengguna Tidak Ditemukan"
          description="Tidak ada pengguna yang sesuai dengan filter pencarian Anda."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Nama & Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Stand Terkait</th>
                  <th className="px-4 py-3">Status Akun</th>
                  <th className="px-4 py-3">Terdaftar</th>
                  <th className="px-4 py-3 text-right">Pengaturan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const isBusy = busyUserId === user.id;
                  return (
                    <tr
                      key={user.id}
                      className={user.isActive ? 'hover:bg-slate-50' : 'bg-slate-100/70 opacity-80'}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {user.tenant ? `${user.tenant.boothCode} — ${user.tenant.name}` : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            user.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {user.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTimeID(user.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <select
                            aria-label={`Ubah role ${user.name}`}
                            disabled={isBusy}
                            value={user.role}
                            onChange={(e) => void handleChangeRole(user, e.target.value as Role)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-kanpus-blue focus:outline-none disabled:opacity-60"
                          >
                            <option value="CUSTOMER">CUSTOMER</option>
                            <option value="TENANT">TENANT</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleUserActive(user)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
                              user.isActive
                                ? 'bg-red-600 hover:bg-red-700'
                                : 'bg-emerald-600 hover:bg-emerald-700'
                            }`}
                          >
                            {isBusy ? 'Menyimpan...' : user.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
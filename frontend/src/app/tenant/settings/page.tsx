'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, tenantsApi } from '@/lib/api';
import type { TenantDto } from '@/types/api';

export default function TenantSettingsPage() {
  const [tenant, setTenant] = useState<TenantDto | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadTenantProfile() {
      try {
        const data = await tenantsApi.getMe();
        if (active) {
          setTenant(data);
          setName(data.name);
          setDescription(data.description ?? '');
          setImageUrl(data.imageUrl ?? '');
          setLoadError(null);
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat profil stand kantin.'
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadTenantProfile();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleToggleOpen = async () => {
    if (!tenant) return;
    setErrorMessage(null);
    setFeedbackMessage(null);

    if (!tenant.isActive) {
      setErrorMessage(
        'Stand sedang dinonaktifkan oleh Admin Kantin. Hubungi Admin sebelum membuka stand.'
      );
      return;
    }

    setIsTogglingStatus(true);
    try {
      const updated = await tenantsApi.updateMyStatus({
        isOpen: !tenant.isOpen,
      });
      setTenant(updated);
      setFeedbackMessage(
        updated.isOpen
          ? 'Stand berhasil dibuka. Pelanggan kini dapat memesan menu Anda.'
          : 'Stand berhasil ditutup sementara. Menu tidak dapat dipesan pelanggan.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal memperbarui status operasional stand.'
      );
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setErrorMessage(null);
    setFeedbackMessage(null);

    if (!name.trim()) {
      setErrorMessage('Nama stand wajib diisi.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await tenantsApi.updateMe({
        name: name.trim(),
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
      });
      setTenant(updated);
      setName(updated.name);
      setDescription(updated.description ?? '');
      setImageUrl(updated.imageUrl ?? '');
      setFeedbackMessage('Informasi profil stand berhasil diperbarui.');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal menyimpan perubahan profil stand.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState label="Memuat pengaturan stand..." />;
  }

  if (loadError || !tenant) {
    return (
      <ErrorBanner
        message={loadError ?? 'Profil stand tidak ditemukan.'}
        onRetry={() => {
          setIsLoading(true);
          setLoadError(null);
          setReloadTick((t) => t + 1);
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">Pengaturan Stand</h1>
        <p className="mt-1 text-sm text-slate-600">
          Atur status buka/tutup operasional stand serta informasi yang tampil ke mahasiswa.
        </p>
      </div>

      {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

      {feedbackMessage ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          {feedbackMessage}
        </div>
      ) : null}

      {/* Kartu Toggle Status Buka / Tutup Stand */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">Status Operasional Stand</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  tenant.isOpen && tenant.isActive
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tenant.isOpen && tenant.isActive ? 'BUKA' : 'TUTUP'}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {tenant.isOpen
                ? 'Stand sedang menerima pesanan online dari pelanggan.'
                : 'Stand sedang tutup. Kartu stand dan menu akan tampil nonaktif di halaman pelanggan.'}
            </p>
            {!tenant.isActive ? (
              <p className="mt-1 text-xs font-semibold text-red-600">
                Catatan: Status akun stand dinonaktifkan oleh Admin Kantin.
              </p>
            ) : null}
          </div>

          <button
            type="button"
            disabled={isTogglingStatus}
            onClick={() => void handleToggleOpen()}
            className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition disabled:opacity-60 cursor-pointer ${
              tenant.isOpen
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isTogglingStatus
              ? 'Memproses...'
              : tenant.isOpen
                ? 'Tutup Stand Sekarang'
                : 'Buka Stand Sekarang'}
          </button>
        </div>
      </section>

      {/* Form Informasi Profil Stand */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <h2 className="text-base font-bold text-slate-900">Profil Stand</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="tenant-name" className="block text-xs font-semibold text-slate-700">
              Nama Stand
            </label>
            <input
              id="tenant-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="booth-code" className="block text-xs font-semibold text-slate-700">
              Kode Stand
            </label>
            <input
              id="booth-code"
              type="text"
              value={tenant.boothCode}
              disabled
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="tenant-desc" className="block text-xs font-semibold text-slate-700">
            Deskripsi Singkat
          </label>
          <textarea
            id="tenant-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contoh: Menyediakan aneka penyetan, ayam geprek, dan nasi campur."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="tenant-image" className="block text-xs font-semibold text-slate-700">
            URL Gambar Stand (Opsional)
          </label>
          <input
            id="tenant-image"
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/stand.jpg"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-kanpus-blue px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-kanpus-navy disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  );
}
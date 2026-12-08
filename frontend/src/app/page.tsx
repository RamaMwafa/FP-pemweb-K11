'use client';

import { useEffect, useState } from 'react';
import { ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, apiFetch } from '@/lib/api';

type DatabaseHealthStatus = 'connected' | 'not_configured' | 'error';

interface HealthResponse {
  status: string;
  service: string;
  database: DatabaseHealthStatus;
  timestamp: string;
}

const DB_STATUS_LABEL: Record<
  DatabaseHealthStatus,
  { text: string; badgeClass: string }
> = {
  connected: {
    text: 'Terhubung',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  not_configured: {
    text: 'Belum Dikonfigurasi',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  error: {
    text: 'Gagal Terhubung',
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
  },
};

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((prev) => prev + 1);
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchHealth() {
      try {
        const data = await apiFetch<HealthResponse>('/health');
        if (!cancelled) {
          setHealth(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setHealth(null);
          if (err instanceof ApiError) {
            setError(err.message);
          } else {
            setError('Gagal memeriksa status server.');
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchHealth();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const dbBadge = health ? DB_STATUS_LABEL[health.database] : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            FP-pemweb-K11 · Fondasi Tech Stack
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Pemesanan Kantin Kampus Online
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Halaman status integrasi Next.js, Express, Prisma, dan PostgreSQL (Neon).
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50 sm:self-auto"
        >
          {loading ? 'Memeriksa...' : 'Muat Ulang Status'}
        </button>
      </header>

      {loading ? <LoadingState label="Memeriksa koneksi ke backend Express..." /> : null}

      {!loading && error ? (
        <ErrorBanner message={error} onRetry={handleRefresh} />
      ) : null}

      {!loading && health && dbBadge ? (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Status Backend API</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-lg font-semibold text-slate-900">
                {health.service}
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                Terhubung
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Terakhir dicek: {new Date(health.timestamp).toLocaleString('id-ID')}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Status Database (PostgreSQL / Neon)
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-lg font-semibold text-slate-900">Prisma ORM</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${dbBadge.badgeClass}`}
              >
                {dbBadge.text}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Atur <code className="font-mono">DATABASE_URL</code> di{' '}
              <code className="font-mono">backend/.env</code> untuk menghubungkan Neon.
            </p>
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Ringkasan Tech Stack
        </h2>
        <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
          <li>• Frontend: Next.js (App Router), React, Tailwind CSS</li>
          <li>• Backend: Node.js, Express 5, TypeScript, Zod</li>
          <li>• Database: PostgreSQL (Neon-ready) + Prisma 6</li>
          <li>• Keamanan Akun: Password hashing dengan bcryptjs</li>
        </ul>
        <p className="mt-4 rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
          Catatan: Halaman fitur pemesanan kantin kampus (daftar menu, detail pesanan,
          formulir, dan dashboard monitoring) akan ditambahkan setelah draf proses bisnis
          selesai difinalisasi.
        </p>
      </section>
    </main>
  );
}

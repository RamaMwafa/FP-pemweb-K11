'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MenuCard } from '@/components/customer/MenuCard';
import { ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { useCart } from '@/context/CartContext';
import { ApiError, menusApi } from '@/lib/api';
import type { MenuItemDto } from '@/types/api';

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

function MenuDetailContent() {
  const params = useParams<{ id: string }>();
  const { addItem } = useCart();

  const [menu, setMenu] = useState<MenuItemDto | null>(null);
  const [relatedMenus, setRelatedMenus] = useState<MenuItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMenuDetail() {
      try {
        const item = await menusApi.getById(params.id);
        const relatedRes = await menusApi.list({
          tenantId: item.tenantId,
          limit: 4,
        });

        if (active) {
          setMenu(item);
          setRelatedMenus(
            relatedRes.data.filter((entry) => entry.id !== item.id).slice(0, 2)
          );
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
                : 'Gagal memuat detail menu dari server.'
            );
          }
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadMenuDetail();

    return () => {
      active = false;
    };
  }, [params.id, reloadTick]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setReloadTick((prev) => prev + 1);
  }

  if (loading) {
    return <LoadingState label="Memuat detail menu..." />;
  }

  if (error) {
    return (
      <div className="space-y-4 pb-12">
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-kanpus-blue hover:underline"
        >
          ← Kembali ke Daftar Menu
        </Link>
        <ErrorBanner message={error} onRetry={handleRetry} />
      </div>
    );
  }

  if (notFound || !menu) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-2xl font-bold text-kanpus-navy">
          Menu tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-kanpus-muted">
          Menu yang kamu cari mungkin sudah dihapus atau URL-nya salah.
        </p>
        <Link
          href="/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95"
        >
          ← Kembali ke Daftar Menu
        </Link>
      </div>
    );
  }

  const tenantOpen = menu.tenant.isActive && menu.tenant.isOpen;
  const canOrder = menu.isAvailable && tenantOpen && menu.stock > 0;
  const maxQty = Math.max(1, menu.stock);
  const hasImage = Boolean(menu.imageUrl && menu.imageUrl.trim().length > 0);

  const handleAddToCart = () => {
    if (!canOrder) return;
    addItem(menu, quantity, notes.trim() || undefined);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Breadcrumb / Tombol Kembali */}
      <div>
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-kanpus-blue hover:underline"
        >
          ← Kembali ke Daftar Menu
        </Link>
      </div>

      {/* Konten Utama Detail Menu */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl bg-white p-6 sm:p-8 shadow-sm border border-kanpus-sky/40 md:grid-cols-2">
        {/* Foto Menu */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-kanpus-ice">
          {hasImage ? (
            <img
              src={menu.imageUrl!}
              alt={menu.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">
              Foto Menu
            </div>
          )}
          {!canOrder && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-kanpus-navy shadow">
                {!tenantOpen ? 'Tenant Sedang Tutup' : 'Stok Habis'}
              </span>
            </div>
          )}
        </div>

        {/* Info & Form Pesan */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-kanpus-ice px-3 py-1 text-xs font-semibold text-kanpus-blue">
                {menu.category.name}
              </span>
              {menu.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full border border-kanpus-sky/60 bg-white px-2.5 py-0.5 text-xs font-medium text-kanpus-navy"
                >
                  {tag.name}
                </span>
              ))}
              <span className="text-xs text-kanpus-muted">
                • Stok: {menu.stock}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
              {menu.name}
            </h1>

            <Link
              href={`/tenants/${menu.tenantId}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-kanpus-muted hover:text-kanpus-blue"
            >
              <span>📍</span>
              <span>
                {menu.tenant.name} ({menu.tenant.boothCode})
              </span>
            </Link>

            <p className="text-2xl font-bold text-kanpus-blue pt-1">
              {formatRupiah(menu.price)}
            </p>

            {menu.description && (
              <p className="text-sm leading-relaxed text-kanpus-muted">
                {menu.description}
              </p>
            )}
          </div>

          {/* Catatan + Jumlah + Tombol Keranjang */}
          <div className="space-y-4 border-t border-kanpus-sky/40 pt-5">
            <div>
              <label
                htmlFor="order-notes"
                className="mb-1.5 block text-xs font-semibold text-kanpus-navy"
              >
                Catatan (opsional)
              </label>
              <input
                id="order-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={!canOrder}
                placeholder="Contoh: tidak pedas, pisah saus..."
                className="w-full rounded-xl border border-kanpus-sky/60 px-3.5 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-kanpus-blue focus:outline-none bg-gray-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Stepper Jumlah */}
              <div className="flex items-center rounded-full border border-kanpus-sky/60 bg-kanpus-ice/40">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!canOrder || quantity <= 1}
                  className="px-3.5 py-2 text-base font-bold text-kanpus-navy disabled:opacity-40 cursor-pointer"
                >
                  −
                </button>
                <span className="min-w-8 text-center text-sm font-bold text-kanpus-navy">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={!canOrder || quantity >= maxQty}
                  className="px-3.5 py-2 text-base font-bold text-kanpus-navy disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Tombol Tambah ke Keranjang */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!canOrder}
                className="flex-1 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {addedFeedback
                  ? '✓ Ditambahkan ke Keranjang'
                  : canOrder
                  ? `Tambah ke Keranjang • ${formatRupiah(menu.price * quantity)}`
                  : 'Tidak Tersedia'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Menu Lain dari Tenant yang Sama */}
      {relatedMenus.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-kanpus-navy">
              Menu Lain dari {menu.tenant.name}
            </h2>
            <Link
              href={`/tenants/${menu.tenantId}`}
              className="text-sm font-semibold text-kanpus-blue hover:underline"
            >
              Lihat tenant →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {relatedMenus.map((item) => (
              <MenuCard key={item.id} menu={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function MenuDetailPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat detail menu..." />}>
      <MenuDetailContent />
    </Suspense>
  );
}


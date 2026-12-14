'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MenuCard } from '@/components/customer/MenuCard';
import { MOCK_MENUS } from '@/lib/mockCustomer';
import { useCart } from '@/context/CartContext';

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
  const menu = MOCK_MENUS.find((item) => item.id === params.id);

  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  if (!menu) {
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

  const canOrder = menu.isAvailable && menu.tenantIsOpen && menu.stock > 0;
  const maxQty = Math.max(1, menu.stock);

  const relatedMenus = MOCK_MENUS.filter(
    (item) => item.tenantId === menu.tenantId && item.id !== menu.id
  ).slice(0, 2);

  const handleAddToCart = () => {
    if (!menu || !canOrder) return;
    addItem({
      menuId: menu.id,
      name: menu.name,
      price: menu.price,
      imageUrl: menu.imageUrl,
      tenantId: menu.tenantId,
      tenantName: menu.tenantName,
      quantity,
      note: notes,
    });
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
          <img
            src={menu.imageUrl}
            alt={menu.name}
            className="h-full w-full object-cover"
          />
          {!canOrder && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-kanpus-navy shadow">
                {!menu.tenantIsOpen ? 'Tenant Sedang Tutup' : 'Stok Habis'}
              </span>
            </div>
          )}
        </div>

        {/* Info & Form Pesan */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-kanpus-ice px-3 py-1 text-xs font-semibold text-kanpus-blue">
                {menu.category}
              </span>
              <span className="text-xs font-semibold text-amber-500">
                ★ {menu.rating.toFixed(1)}
              </span>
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
              <span>{menu.tenantName}</span>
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
              Menu Lain dari {menu.tenantName}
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
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-kanpus-muted">
          Memuat detail menu...
        </div>
      }
    >
      <MenuDetailContent />
    </Suspense>
  );
}


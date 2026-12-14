'use client';

import Link from "next/link";
import { useCart } from "@/context/CartContext";

const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
}).format(amount);

export default function CartPage() {
  const { items, totalItems, subtotal, updateQuantity, removeItem, clearCart } =
    useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-kanpus-ice text-3xl">
          🛒
        </div>
        <h1 className="mt-4 text-2xl font-bold text-kanpus-navy">
          Keranjang masih kosong
        </h1>
        <p className="mt-2 text-sm text-kanpus-muted">
          Yuk jelajahi menu favoritmu di Kantin Pusat ITS dan masukkan ke
          keranjang!
        </p>
        <Link
          href="/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95"
        >
          Lihat Daftar Menu →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
            Keranjang Belanja
          </h1>
          <p className="mt-1 text-sm text-kanpus-muted">
            {totalItems} item siap dipesan
          </p>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
        >
          Kosongkan Keranjang
        </button>
      </section>

      {/* Konten Utama: List Item + Ringkasan */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Daftar Item */}
        <section className="lg:col-span-2 space-y-3">
          {items.map((item) => (
            <div
              key={`${item.menuId}-${item.note ?? ''}`}
              className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-kanpus-sky/40"
            >
              {/* Foto Menu */}
              <div className="h-24 w-full sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl bg-kanpus-ice">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                    Menu
                  </div>
                )}
              </div>

              {/* Info Menu */}
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs font-medium text-kanpus-blue">
                  {item.tenantName}
                </p>
                <Link
                  href={`/menu/${item.menuId}`}
                  className="block truncate font-bold text-kanpus-navy hover:underline"
                >
                  {item.name}
                </Link>
                <p className="text-sm font-semibold text-kanpus-navy">
                  {formatRupiah(item.price)}
                </p>
                {item.note && (
                  <p className="text-xs text-kanpus-muted">
                    Catatan: <span className="italic">{item.note}</span>
                  </p>
                )}
              </div>

              {/* Stepper Jumlah & Hapus */}
              <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2">
                <div className="flex items-center rounded-full border border-kanpus-sky/60 bg-kanpus-ice/40">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item.menuId, item.quantity - 1, item.note)
                    }
                    aria-label="Kurangi jumlah"
                    className="px-3 py-1 text-sm font-bold text-kanpus-navy hover:text-kanpus-blue cursor-pointer"
                  >
                    −
                  </button>
                  <span className="min-w-7 text-center text-sm font-semibold text-kanpus-navy">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item.menuId, item.quantity + 1, item.note)
                    }
                    aria-label="Tambah jumlah"
                    className="px-3 py-1 text-sm font-bold text-kanpus-navy hover:text-kanpus-blue cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.menuId, item.note)}
                  className="text-xs font-medium text-rose-500 hover:underline cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Ringkasan Pesanan */}
        <aside className="rounded-2xl bg-white p-5 shadow-sm border border-kanpus-sky/40 space-y-4">
          <h2 className="text-lg font-bold text-kanpus-navy">
            Ringkasan Pesanan
          </h2>

          <div className="space-y-2 border-b border-slate-100 pb-4 text-sm">
            <div className="flex justify-between text-kanpus-muted">
              <span>Total Item</span>
              <span>{totalItems} item</span>
            </div>
            <div className="flex justify-between text-kanpus-muted">
              <span>Subtotal</span>
              <span className="font-medium text-kanpus-navy">
                {formatRupiah(subtotal)}
              </span>
            </div>
          </div>

          <div className="flex justify-between text-base font-bold text-kanpus-navy">
            <span>Total Bayar</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>

          <Link
            href="/checkout"
            className="block w-full rounded-full bg-kanpus-yellow py-3 text-center text-sm font-bold text-kanpus-navy shadow-sm transition hover:brightness-95"
          >
            Lanjut ke Checkout →
          </Link>

          <Link
            href="/menu"
            className="block w-full text-center text-xs font-semibold text-kanpus-blue hover:underline"
          >
            + Tambah Menu Lain
          </Link>
        </aside>
      </div>
    </div>
  );
}
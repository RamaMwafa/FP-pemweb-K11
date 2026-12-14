'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

type OrderType = 'dine-in' | 'takeaway';
type PaymentMethod = 'qris' | 'cash';

interface OrderReceipt {
    orderCode: string;
    customerName: string;
    phone: string;
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    totalItems: number;
    totalAmount: number;
}

const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
}).format(amount);

export default function CheckoutPage() {
  const { items, totalItems, subtotal, clearCart } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [extraNote, setExtraNote] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!customerName.trim() || !phone.trim()) {
      setError('Nama pemesan dan nomor WhatsApp wajib diisi.');
      return;
    }

    setError('');
    const randomCode = `KNP-${Math.floor(100000 + Math.random() * 900000)}`;

    setReceipt({
      orderCode: randomCode,
      customerName: customerName.trim(),
      phone: phone.trim(),
      orderType,
      paymentMethod,
      totalItems,
      totalAmount: subtotal,
    });

    clearCart();
  };

  // Tampilan setelah pesanan berhasil dibuat
  if (receipt) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <div className="rounded-2xl border border-kanpus-sky/40 bg-white p-6 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-600">
            ✓
          </div>

          <div>
            <h1 className="text-2xl font-bold text-kanpus-navy">
              Pesanan Berhasil Dibuat!
            </h1>
            <p className="mt-1 text-sm text-kanpus-muted">
              Tunjukkan kode pesanan ini saat mengambil pesanan di stan.
            </p>
          </div>

          <div className="rounded-xl bg-kanpus-ice/60 p-4 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-kanpus-muted">Kode Pesanan</span>
              <span className="font-bold text-kanpus-navy">{receipt.orderCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-kanpus-muted">Pemesan</span>
              <span className="font-medium text-kanpus-navy">{receipt.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-kanpus-muted">Tipe Pesanan</span>
              <span className="font-medium text-kanpus-navy">
                {receipt.orderType === 'dine-in' ? 'Makan di Tempat' : 'Bungkus (Takeaway)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-kanpus-muted">Metode Bayar</span>
              <span className="font-medium text-kanpus-navy">
                {receipt.paymentMethod === 'qris' ? 'QRIS' : 'Tunai di Kasir'}
              </span>
            </div>
            <div className="flex justify-between border-t border-kanpus-sky/40 pt-2 font-bold text-kanpus-navy">
              <span>Total Bayar ({receipt.totalItems} item)</span>
              <span>{formatRupiah(receipt.totalAmount)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/menu"
              className="flex-1 rounded-full bg-kanpus-yellow py-2.5 text-sm font-bold text-kanpus-navy transition hover:brightness-95"
            >
              Pesan Lagi
            </Link>
            <Link
              href="/"
              className="flex-1 rounded-full border border-kanpus-sky/60 py-2.5 text-sm font-semibold text-kanpus-navy transition hover:bg-kanpus-ice/50"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Kalau keranjang kosong
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-2xl font-bold text-kanpus-navy">
          Belum ada pesanan untuk di-checkout
        </h1>
        <p className="mt-2 text-sm text-kanpus-muted">
          Tambahkan menu ke keranjang terlebih dahulu sebelum melanjutkan ke
          pembayaran.
        </p>
        <Link
          href="/menu"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95"
        >
          Jelajahi Menu →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
            Checkout Pesanan
          </h1>
          <p className="mt-1 text-sm text-kanpus-muted">
            Lengkapi data pemesan dan pilih metode pembayaran
          </p>
        </div>

        <Link
          href="/cart"
          className="text-xs font-semibold text-kanpus-blue hover:underline"
        >
          ← Kembali ke Keranjang
        </Link>
      </section>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
      >
        {/* Form Kiri */}
        <div className="lg:col-span-2 space-y-5">
          {/* Data Pemesan */}
          <section className="rounded-2xl border border-kanpus-sky/40 bg-white p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-kanpus-navy">
              Data Pemesan
            </h2>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="customerName"
                  className="mb-1 block text-xs font-semibold text-kanpus-navy"
                >
                  Nama Lengkap / Panggilan *
                </label>
                <input
                  id="customerName"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Asha"
                  className="w-full rounded-xl border border-kanpus-sky/60 px-3.5 py-2.5 text-sm text-kanpus-navy outline-none focus:border-kanpus-blue"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="mb-1 block text-xs font-semibold text-kanpus-navy"
                >
                  Nomor WhatsApp *
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-xl border border-kanpus-sky/60 px-3.5 py-2.5 text-sm text-kanpus-navy outline-none focus:border-kanpus-blue"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="extraNote"
                className="mb-1 block text-xs font-semibold text-kanpus-navy"
              >
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="extraNote"
                rows={2}
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="Misal: diambil jam 12.15, pisah sambal, dll."
                className="w-full rounded-xl border border-kanpus-sky/60 px-3.5 py-2 text-sm text-kanpus-navy outline-none focus:border-kanpus-blue"
              />
            </div>
          </section>

          {/* Tipe Pesanan */}
          <section className="rounded-2xl border border-kanpus-sky/40 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-kanpus-navy">
              Tipe Pesanan
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'dine-in' as const, label: 'Makan di Tempat' },
                { value: 'takeaway' as const, label: 'Bungkus (Takeaway)' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setOrderType(option.value)}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                    orderType === option.value
                      ? 'border-kanpus-blue bg-kanpus-ice/70 text-kanpus-navy'
                      : 'border-kanpus-sky/40 bg-white text-kanpus-muted hover:bg-slate-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          {/* Metode Pembayaran */}
          <section className="rounded-2xl border border-kanpus-sky/40 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-kanpus-navy">
              Metode Pembayaran
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  value: 'qris' as const,
                  title: 'QRIS',
                  desc: 'Bayar cepat via e-wallet / m-banking',
                },
                {
                  value: 'cash' as const,
                  title: 'Tunai di Kasir',
                  desc: 'Bayar langsung saat ambil pesanan',
                },
              ].map((method) => (
                <button
                  key={method.value}
                  type="button"
                  onClick={() => setPaymentMethod(method.value)}
                  className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                    paymentMethod === method.value
                      ? 'border-kanpus-blue bg-kanpus-ice/70'
                      : 'border-kanpus-sky/40 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-bold text-kanpus-navy">
                    {method.title}
                  </p>
                  <p className="mt-0.5 text-xs text-kanpus-muted">
                    {method.desc}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Ringkasan Kanan */}
        <aside className="rounded-2xl border border-kanpus-sky/40 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-kanpus-navy">
            Ringkasan Pesanan
          </h2>

          <ul className="divide-y divide-slate-100 text-sm">
            {items.map((item) => (
              <li
                key={`${item.menuId}-${item.note ?? ''}`}
                className="flex justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-kanpus-navy">
                    {item.quantity}x {item.name}
                  </p>
                  <p className="text-xs text-kanpus-muted">{item.tenantName}</p>
                  {item.note && (
                    <p className="text-xs italic text-kanpus-muted">
                      “{item.note}”
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium text-kanpus-navy">
                  {formatRupiah(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-kanpus-navy">
            <span>Total Bayar</span>
            <span>{formatRupiah(subtotal)}</span>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-kanpus-yellow py-3 text-sm font-bold text-kanpus-navy shadow-sm transition hover:brightness-95 cursor-pointer"
          >
            Konfirmasi & Buat Pesanan
          </button>
        </aside>
      </form>
    </div>
  );
}
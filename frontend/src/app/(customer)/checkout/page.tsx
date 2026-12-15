'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { ApiError, ordersApi } from '@/lib/api';
import type {
  CheckoutResponse,
  FulfillmentMethod,
  PaymentMethod,
} from '@/types/api';

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);

export default function CheckoutPage() {
  const { items, totalAmount, isMultiTenant, clearCart } = useCart();

  const [fulfillmentMethod, setFulfillmentMethod] =
    useState<FulfillmentMethod>('SELF_PICKUP');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [needsLogin, setNeedsLogin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [receipt, setReceipt] = useState<CheckoutResponse | null>(null);

  const cashAllowed = !isMultiTenant && fulfillmentMethod === 'SELF_PICKUP';
  const effectivePaymentMethod: PaymentMethod = cashAllowed ? paymentMethod : 'QRIS';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (fulfillmentMethod === 'DELIVERY' && !deliveryLocation.trim()) {
      setError('Lokasi pengantaran wajib diisi untuk metode antar.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setNeedsLogin(false);

      const response = await ordersApi.checkout({
        items: items.map((item) => ({
          menuItemId: item.menu.id,
          quantity: item.quantity,
          ...(item.notes ? { notes: item.notes } : {}),
        })),
        fulfillmentMethod,
        ...(fulfillmentMethod === 'DELIVERY'
          ? { deliveryLocation: deliveryLocation.trim() }
          : {}),
        paymentMethod: effectivePaymentMethod,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });

      setReceipt(response);
      clearCart();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setNeedsLogin(true);
          setError('Sesi login belum aktif. Silakan login terlebih dahulu.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Gagal membuat pesanan. Pastikan server backend aktif.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulateQrisPayment = async () => {
    if (!receipt) return;

    try {
      setIsPaying(true);
      setError('');

      if (receipt.checkoutGroupId) {
        const res = await ordersApi.payCheckoutGroupQris(
          receipt.checkoutGroupId
        );
        setReceipt({
          checkoutGroupId: res.checkoutGroupId,
          orders: res.orders,
        });
      } else if (receipt.orders[0]) {
        const res = await ordersApi.payQris(receipt.orders[0].id);
        setReceipt({
          checkoutGroupId: null,
          orders: [res.order],
        });
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Gagal memproses pembayaran QRIS.'
      );
    } finally {
      setIsPaying(false);
    }
  };

  // Tampilan struk setelah pesanan berhasil dibuat
  if (receipt) {
    const grandTotal = receipt.orders.reduce(
      (sum, order) => sum + order.totalAmount,
      0
    );
    const hasUnpaidQris = receipt.orders.some(
      (o) => o.paymentMethod === 'QRIS' && o.paymentStatus === 'UNPAID'
    );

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
              {hasUnpaidQris
                ? 'Selesaikan pembayaran QRIS agar stan segera memproses pesananmu.'
                : 'Tunjukkan kode pesanan ini saat pengambilan pesanan.'}
            </p>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          <div className="rounded-xl bg-kanpus-ice/60 p-4 text-left text-sm space-y-3">
            {receipt.orders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between border-b border-kanpus-sky/30 pb-2 last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="font-bold text-kanpus-navy">
                    {order.orderCode}
                  </p>
                  <p className="text-xs text-kanpus-muted">
                    {order.tenant.name} ({order.tenant.boothCode})
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-kanpus-navy">
                    {formatRupiah(order.totalAmount)}
                  </p>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      order.paymentStatus === 'PAID'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {order.paymentStatus === 'PAID' ? 'Lunas' : 'Belum Bayar'}
                  </span>
                </div>
              </div>
            ))}

            <div className="flex justify-between pt-1 text-xs text-kanpus-muted">
              <span>Metode Pengambilan</span>
              <span className="font-medium text-kanpus-navy">
                {receipt.orders[0]?.fulfillmentMethod === 'DELIVERY'
                  ? `Antar (${receipt.orders[0]?.deliveryLocation ?? '-'})`
                  : 'Ambil di Stan'}
              </span>
            </div>

            <div className="flex justify-between border-t border-kanpus-sky/40 pt-2 font-bold text-kanpus-navy">
              <span>Total Pembayaran</span>
              <span>{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          {hasUnpaidQris && (
            <button
              type="button"
              onClick={handleSimulateQrisPayment}
              disabled={isPaying}
              className="w-full rounded-full bg-kanpus-blue py-2.5 text-sm font-bold text-white transition hover:brightness-95 cursor-pointer disabled:opacity-60"
            >
              {isPaying ? 'Memverifikasi QRIS...' : 'Bayar QRIS Sekarang'}
            </button>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href="/orders"
              className="flex-1 rounded-full bg-kanpus-yellow py-2.5 text-sm font-bold text-kanpus-navy transition hover:brightness-95"
            >
              Lihat Status Pesanan
            </Link>
            <Link
              href="/menu"
              className="flex-1 rounded-full border border-kanpus-sky/60 py-2.5 text-sm font-semibold text-kanpus-navy transition hover:bg-kanpus-ice/50"
            >
              Pesan Lagi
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
            Pilih metode pengambilan dan pembayaran pesananmu
          </p>
        </div>

        <Link
          href="/cart"
          className="text-xs font-semibold text-kanpus-blue hover:underline"
        >
          ← Kembali ke Keranjang
        </Link>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-600">
          <span>{error}</span>
          {needsLogin && (
            <Link
              href="/login"
              className="rounded-full bg-kanpus-blue px-4 py-1.5 text-xs font-bold text-white hover:bg-kanpus-navy"
            >
              Login Sekarang →
            </Link>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
      >
        {/* Form Kiri */}
        <div className="lg:col-span-2 space-y-5">
          {/* Metode Pengambilan */}
          <section className="rounded-2xl border border-kanpus-sky/40 bg-white p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-kanpus-navy">
              Metode Pengambilan
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  value: 'SELF_PICKUP' as const,
                  title: 'Ambil di Stan',
                  desc: 'Ambil langsung di stan kantin saat siap',
                },
                {
                  value: 'DELIVERY' as const,
                  title: 'Antar ke Lokasi',
                  desc: 'Diantar ke gedung / ruang kuliah di ITS',
                },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setFulfillmentMethod(option.value);
                    if (option.value === 'DELIVERY') {
                      setPaymentMethod('QRIS');
                    }
                  }}
                  className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                    fulfillmentMethod === option.value
                      ? 'border-kanpus-blue bg-kanpus-ice/70'
                      : 'border-kanpus-sky/40 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-bold text-kanpus-navy">
                    {option.title}
                  </p>
                  <p className="mt-0.5 text-xs text-kanpus-muted">
                    {option.desc}
                  </p>
                </button>
              ))}
            </div>

            {fulfillmentMethod === 'DELIVERY' && (
              <div>
                <label
                  htmlFor="deliveryLocation"
                  className="mb-1 block text-xs font-semibold text-kanpus-navy"
                >
                  Lokasi Pengantaran *
                </label>
                <input
                  id="deliveryLocation"
                  type="text"
                  value={deliveryLocation}
                  onChange={(e) => setDeliveryLocation(e.target.value)}
                  placeholder="Contoh: Gedung Tower 2 Lantai 3 / Lab Pemrograman"
                  className="w-full rounded-xl border border-kanpus-sky/60 px-3.5 py-2.5 text-sm text-kanpus-navy outline-none focus:border-kanpus-blue"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="notes"
                className="mb-1 block text-xs font-semibold text-kanpus-navy"
              >
                Catatan Pesanan (Opsional)
              </label>
              <textarea
                id="notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: diambil jam 12.15, pisah sambal, dll."
                className="w-full rounded-xl border border-kanpus-sky/60 px-3.5 py-2 text-sm text-kanpus-navy outline-none focus:border-kanpus-blue"
              />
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
                  value: 'QRIS' as const,
                  title: 'QRIS',
                  desc: 'Bayar cepat via e-wallet / m-banking',
                },
                {
                  value: 'CASH' as const,
                  title: 'Tunai di Kasir',
                  desc: 'Bayar tunai langsung ke penjual',
                },
              ].map((method) => {
                const isDisabled = method.value === 'CASH' && !cashAllowed;
                const isSelected = effectivePaymentMethod === method.value;
                return (
                  <button
                    key={method.value}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setPaymentMethod(method.value)}
                    className={`rounded-xl border p-4 text-left transition ${
                      isDisabled
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-55'
                        : isSelected
                          ? 'cursor-pointer border-kanpus-blue bg-kanpus-ice/70'
                          : 'cursor-pointer border-kanpus-sky/40 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-bold text-kanpus-navy">
                      {method.title}
                    </p>
                    <p className="mt-0.5 text-xs text-kanpus-muted">
                      {method.desc}
                    </p>
                  </button>
                );
              })}
            </div>
            {!cashAllowed && (
              <p className="text-xs text-kanpus-muted">
                Pembayaran tunai hanya tersedia untuk pesanan dari 1 stan dengan metode Ambil di Stan.
              </p>
            )}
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
                key={item.menu.id}
                className="flex justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-kanpus-navy">
                    {item.quantity}x {item.menu.name}
                  </p>
                  <p className="text-xs text-kanpus-muted">
                    {item.menu.tenant.name}
                  </p>
                  {item.notes && (
                    <p className="text-xs italic text-kanpus-muted">
                      “{item.notes}”
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-medium text-kanpus-navy">
                  {formatRupiah(item.menu.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-kanpus-navy">
            <span>Total Bayar</span>
            <span>{formatRupiah(totalAmount)}</span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-kanpus-yellow py-3 text-sm font-bold text-kanpus-navy shadow-sm transition hover:brightness-95 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Memproses Pesanan...' : 'Konfirmasi & Buat Pesanan'}
          </button>
        </aside>
      </form>
    </div>
  );
}
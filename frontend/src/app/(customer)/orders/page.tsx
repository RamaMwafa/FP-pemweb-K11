'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorBanner } from '@/components/ui/StateViews';
import { ApiError, ordersApi } from '@/lib/api';
import type { OrderDto, OrderStatus } from '@/types/api';

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; badgeClass: string; group: 'active' | 'completed' | 'cancelled' }
> = {
  WAITING_FOR_PAYMENT: {
    label: 'Menunggu Pembayaran',
    badgeClass: 'bg-amber-100 text-amber-800',
    group: 'active',
  },
  PENDING: {
    label: 'Menunggu Konfirmasi',
    badgeClass: 'bg-amber-100 text-amber-800',
    group: 'active',
  },
  PREPARING: {
    label: 'Sedang Disiapkan',
    badgeClass: 'bg-sky-100 text-sky-800',
    group: 'active',
  },
  READY_FOR_PICKUP: {
    label: 'Siap Diambil',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    group: 'active',
  },
  ON_DELIVERY: {
    label: 'Sedang Diantar',
    badgeClass: 'bg-indigo-100 text-indigo-800',
    group: 'active',
  },
  COMPLETED: {
    label: 'Selesai',
    badgeClass: 'bg-slate-100 text-slate-700',
    group: 'completed',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    badgeClass: 'bg-rose-100 text-rose-700',
    group: 'cancelled',
  },
};

const formatRupiah = (amount: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);

const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [filter, setFilter] = useState<
    'all' | 'active' | 'completed' | 'cancelled'
  >('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // State untuk form rating inline
  const [ratingOrderId, setRatingOrderId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      setActionError(null);
      const res = await ordersApi.list({
        limit: 50,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      setOrders(res.data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError('Silakan login terlebih dahulu untuk melihat pesananmu.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Gagal memuat daftar pesanan dari server.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchInitialOrders() {
      try {
        const res = await ordersApi.list({
          limit: 50,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        });
        if (active) {
          setOrders(res.data);
        }
      } catch (err) {
        if (active) {
          if (err instanceof ApiError) {
            if (err.status === 401) {
              setError('Silakan login terlebih dahulu untuk melihat pesananmu.');
            } else {
              setError(err.message);
            }
          } else {
            setError('Gagal memuat daftar pesanan dari server.');
          }
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void fetchInitialOrders();

    return () => {
      active = false;
    };
  }, []);

  const updateOrderInState = (updated: OrderDto) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === updated.id ? updated : order))
    );
  };

  const handlePayQris = async (orderId: string) => {
    try {
      setActionError(null);
      setActionLoadingId(orderId);
      const { order } = await ordersApi.payQris(orderId);
      updateOrderInState(order);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Gagal memproses QRIS.'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      setActionError(null);
      setActionLoadingId(orderId);
      const { order } = await ordersApi.cancel(orderId, {
        reason: 'Dibatalkan oleh pelanggan',
      });
      updateOrderInState(order);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Gagal membatalkan pesanan.'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSubmitRating = async (orderId: string) => {
    try {
      setActionError(null);
      setActionLoadingId(orderId);
      const { order } = await ordersApi.rate(orderId, {
        rating: ratingValue,
        ...(reviewComment.trim()
          ? { reviewComment: reviewComment.trim() }
          : {}),
      });
      updateOrderInState(order);
      setRatingOrderId(null);
      setReviewComment('');
      setRatingValue(5);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Gagal mengirim ulasan.'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (filter === 'all') return true;
    return STATUS_CONFIG[order.status].group === filter;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-sm text-kanpus-muted">
            Pantau status pesanan aktif dan lihat riwayat transaksimu
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="rounded-full border border-kanpus-sky/60 bg-white px-4 py-1.5 text-xs font-semibold text-kanpus-navy transition hover:bg-kanpus-ice/50 cursor-pointer"
        >
          ↻ Muat Ulang
        </button>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all' as const, label: 'Semua' },
          { key: 'active' as const, label: 'Sedang Diproses' },
          { key: 'completed' as const, label: 'Selesai' },
          { key: 'cancelled' as const, label: 'Dibatalkan' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              filter === tab.key
                ? 'bg-kanpus-blue text-white shadow-sm'
                : 'border border-kanpus-sky/50 bg-white text-kanpus-navy hover:bg-kanpus-ice/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {actionError && (
        <ErrorBanner message={actionError} onRetry={() => setActionError(null)} />
      )}

      {/* Konten */}
      {isLoading ? (
        <div className="rounded-2xl border border-kanpus-sky/40 bg-white p-10 text-center text-sm text-kanpus-muted shadow-sm">
          Memuat daftar pesanan...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-2">
          <p className="text-sm font-bold text-rose-700">
            Gagal Memuat Pesanan
          </p>
          <p className="text-xs text-rose-600">{error}</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-kanpus-sky/40 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-bold text-kanpus-navy">
            Belum ada pesanan di kategori ini
          </p>
          <p className="mt-1 text-sm text-kanpus-muted">
            Yuk jelajahi menu kantin favoritmu sekarang!
          </p>
          <Link
            href="/menu"
            className="mt-5 inline-flex items-center rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-bold text-kanpus-navy transition hover:brightness-95"
          >
            Lihat Menu →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusInfo = STATUS_CONFIG[order.status];
            const isBusy = actionLoadingId === order.id;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-kanpus-sky/40 bg-white p-5 shadow-sm space-y-4"
              >
                {/* Atas: Stan, Kode & Status */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-kanpus-navy">
                        {order.tenant.name}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {order.tenant.boothCode}
                      </span>
                      <span className="text-xs text-kanpus-muted">•</span>
                      <span className="text-xs font-semibold text-kanpus-blue">
                        {order.orderCode}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-kanpus-muted">
                      {formatDateTime(order.createdAt)} •{' '}
                      {order.fulfillmentMethod === 'DELIVERY'
                        ? `Antar (${order.deliveryLocation ?? '-'})`
                        : 'Ambil di Stan'}{' '}
                      • {order.paymentMethod === 'QRIS' ? 'QRIS' : 'Tunai'} (
                      {order.paymentStatus === 'PAID'
                        ? 'Lunas'
                        : order.paymentStatus === 'REFUNDED'
                        ? 'Refund'
                        : 'Belum Bayar'}
                      )
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${statusInfo.badgeClass}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>

                {/* Daftar Item */}
                <ul className="space-y-2 text-sm">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex justify-between gap-3"
                    >
                      <div>
                        <span className="font-medium text-kanpus-navy">
                          {item.quantity}x {item.menuItemName}
                        </span>
                        {item.notes && (
                          <p className="text-xs italic text-kanpus-muted">
                            “{item.notes}”
                          </p>
                        )}
                      </div>
                      <span className="text-kanpus-navy">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Catatan / Alasan Batal / Rating */}
                {order.notes && (
                  <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-kanpus-muted">
                    Catatan: {order.notes}
                  </p>
                )}

                {order.cancelReason && (
                  <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-600">
                    Alasan pembatalan: {order.cancelReason}
                  </p>
                )}

                {order.rating !== null && (
                  <div className="rounded-lg bg-amber-50/70 px-3 py-2 text-xs text-kanpus-navy">
                    <span className="font-bold text-amber-600">
                      {'★'.repeat(order.rating)}
                      {'☆'.repeat(5 - order.rating)}
                    </span>
                    {order.reviewComment && (
                      <span className="ml-2 text-kanpus-muted">
                        “{order.reviewComment}”
                      </span>
                    )}
                  </div>
                )}

                {/* Form Rating Inline */}
                {ratingOrderId === order.id && (
                  <div className="rounded-xl border border-kanpus-sky/50 bg-kanpus-ice/40 p-4 space-y-3">
                    <p className="text-xs font-bold text-kanpus-navy">
                      Beri Penilaian untuk {order.tenant.name}
                    </p>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatingValue(star)}
                          className={`text-xl cursor-pointer ${
                            star <= ratingValue
                              ? 'text-amber-400'
                              : 'text-slate-300'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Tulis ulasan singkat (opsional)..."
                      className="w-full rounded-lg border border-kanpus-sky/60 bg-white px-3 py-2 text-xs text-kanpus-navy outline-none focus:border-kanpus-blue"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSubmitRating(order.id)}
                        className="rounded-full bg-kanpus-blue px-4 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                      >
                        Kirim Rating
                      </button>
                      <button
                        type="button"
                        onClick={() => setRatingOrderId(null)}
                        className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}

                {/* Bawah: Total & Tombol Aksi */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <span className="text-xs text-kanpus-muted">Total Bayar</span>
                    <p className="text-base font-bold text-kanpus-navy">
                      {formatRupiah(order.totalAmount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === 'WAITING_FOR_PAYMENT' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePayQris(order.id)}
                        className="rounded-full bg-kanpus-blue px-4 py-2 text-xs font-bold text-white transition hover:brightness-95 cursor-pointer disabled:opacity-60"
                      >
                        Bayar QRIS
                      </button>
                    )}

                    {(order.status === 'WAITING_FOR_PAYMENT' ||
                      order.status === 'PENDING') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCancelOrder(order.id)}
                        className="rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer disabled:opacity-60"
                      >
                        Batalkan
                      </button>
                    )}

                    {order.status === 'COMPLETED' &&
                      order.rating === null &&
                      ratingOrderId !== order.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setRatingOrderId(order.id);
                            setRatingValue(5);
                            setReviewComment('');
                          }}
                          className="rounded-full border border-kanpus-blue px-4 py-2 text-xs font-bold text-kanpus-blue transition hover:bg-kanpus-ice/50 cursor-pointer"
                        >
                          ★ Beri Rating
                        </button>
                      )}

                    <Link
                      href={`/tenants/${order.tenantId}`}
                      className="rounded-full bg-kanpus-yellow px-4 py-2 text-xs font-bold text-kanpus-navy transition hover:brightness-95"
                    >
                      Pesan Lagi
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
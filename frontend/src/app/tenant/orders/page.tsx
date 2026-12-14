'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  formatDateTimeID,
  formatRupiah,
  FulfillmentBadge,
  ORDER_STATUS_LABELS,
  OrderStatusBadge,
  PaymentStatusBadge,
} from '@/components/dashboard/DashboardComponents';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, ordersApi } from '@/lib/api';
import type { OrderDto, OrderStatus } from '@/types/api';

type StatusTab = 'ALL' | OrderStatus;

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'WAITING_FOR_PAYMENT', label: 'Belum Bayar' },
  { key: 'PENDING', label: 'Perlu Konfirmasi' },
  { key: 'PREPARING', label: 'Diproses' },
  { key: 'READY_FOR_PICKUP', label: 'Siap Diambil' },
  { key: 'ON_DELIVERY', label: 'Diantar' },
  { key: 'COMPLETED', label: 'Selesai' },
  { key: 'CANCELLED', label: 'Dibatalkan' },
];

export default function TenantOrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [activeTab, setActiveTab] = useState<StatusTab>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // State modal/form penolakan pesanan
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadOrders = useCallback(async (silent = false) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const res = await ordersApi.list({
        limit: 50,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      setOrders(res.data);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal memuat antrean pesanan stand.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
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
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat antrean pesanan stand.'
          );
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

  const filteredOrders = useMemo(() => {
    if (activeTab === 'ALL') return orders;
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const countByTab = useMemo(() => {
    const counts: Record<string, number> = { ALL: orders.length };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const replaceOrder = (updated: OrderDto) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
  };

  const handleConfirmCash = async (orderId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setBusyOrderId(orderId);

    try {
      const { order } = await ordersApi.confirmCash(orderId);
      replaceOrder(order);
      setSuccessMessage(
        `Pembayaran tunai pesanan ${order.orderCode} dikonfirmasi. Pesanan masuk ke antrean konfirmasi.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengonfirmasi pembayaran tunai.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleAcceptOrder = async (order: OrderDto) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setBusyOrderId(order.id);

    try {
      const { order: updated } = await ordersApi.accept(order.id);
      replaceOrder(updated);
      setSuccessMessage(
        `Pesanan ${updated.orderCode} diterima dan sedang disiapkan. Stok menu otomatis berkurang.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : `Gagal menerima pesanan ${order.orderCode}.`
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmReject = async (orderId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!rejectReason.trim()) {
      setErrorMessage('Alasan penolakan wajib diisi agar pelanggan mengetahui penyebabnya.');
      return;
    }

    setBusyOrderId(orderId);
    try {
      const { order: updated } = await ordersApi.reject(orderId, {
        reason: rejectReason.trim(),
      });
      replaceOrder(updated);
      setRejectingOrderId(null);
      setRejectReason('');
      setSuccessMessage(
        updated.paymentStatus === 'REFUNDED'
          ? `Pesanan ${updated.orderCode} ditolak dan dana pelanggan ditandai Refund.`
          : `Pesanan ${updated.orderCode} berhasil ditolak.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Gagal menolak pesanan.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleAdvanceStatus = async (order: OrderDto) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    let nextStatus: 'READY_FOR_PICKUP' | 'ON_DELIVERY' | 'COMPLETED' | null = null;
    if (order.status === 'PREPARING') {
      nextStatus =
        order.fulfillmentMethod === 'DELIVERY' ? 'ON_DELIVERY' : 'READY_FOR_PICKUP';
    } else if (
      order.status === 'READY_FOR_PICKUP' ||
      order.status === 'ON_DELIVERY'
    ) {
      nextStatus = 'COMPLETED';
    }

    if (!nextStatus) return;

    setBusyOrderId(order.id);
    try {
      const { order: updated } = await ordersApi.advanceStatus(order.id, nextStatus);
      replaceOrder(updated);
      setSuccessMessage(
        `Status pesanan ${updated.orderCode} diperbarui menjadi "${ORDER_STATUS_LABELS[updated.status]}".`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Gagal memperbarui status pesanan.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  if (isLoading) {
    return <LoadingState label="Memuat antrean pesanan..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">
            Antrean Pesanan Stand
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Konfirmasi pesanan masuk, kelola proses masak, dan perbarui status pengambilan/pengantaran.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders(true)}
          disabled={isRefreshing}
          className="self-start rounded-lg bg-kanpus-blue px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-kanpus-navy disabled:opacity-60 cursor-pointer"
        >
          {isRefreshing ? 'Menyegarkan...' : 'Segarkan'}
        </button>
      </div>

      {/* Slot Error Banner & Feedback */}
      {errorMessage ? (
        <ErrorBanner message={errorMessage} onRetry={() => void loadOrders(false)} />
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800"
        >
          {successMessage}
        </div>
      ) : null}

      {/* Tab Status Pesanan */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {STATUS_TABS.map((tab) => {
          const isSelected = activeTab === tab.key;
          const count = countByTab[tab.key] || 0;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                isSelected
                  ? 'bg-kanpus-blue text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-kanpus-ice'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Daftar Kartu Pesanan */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          title="Tidak Ada Pesanan di Tab Ini"
          description="Belum ada pesanan pelanggan dengan status yang dipilih."
        />
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isBusy = busyOrderId === order.id;
            return (
              <article
                key={order.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                {/* Header Pesanan */}
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-kanpus-navy">
                        {order.orderCode}
                      </span>
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge
                        method={order.paymentMethod}
                        status={order.paymentStatus}
                      />
                      <FulfillmentBadge method={order.fulfillmentMethod} />
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-800">
                      Pemesan: <span className="font-semibold">{order.customerName}</span> •{' '}
                      <span className="text-xs text-slate-500">
                        {formatDateTimeID(order.createdAt)}
                      </span>
                    </p>
                    {order.deliveryLocation ? (
                      <p className="mt-1 text-xs font-medium text-kanpus-navy">
                        Lokasi Antar: {order.deliveryLocation}
                      </p>
                    ) : null}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Total Tagihan</p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatRupiah(order.totalAmount)}
                    </p>
                  </div>
                </div>

                {/* Rincian Item Pesanan */}
                <div className="mt-3 space-y-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-800">
                          <span className="font-bold text-kanpus-blue">{item.quantity}x</span>{' '}
                          {item.menuItemName}
                        </p>
                        {item.notes ? (
                          <p className="text-xs text-slate-500">Catatan item: {item.notes}</p>
                        ) : null}
                      </div>
                      <span className="font-medium text-slate-700">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {order.notes ? (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                    <span className="font-semibold">Catatan Pesanan:</span> {order.notes}
                  </p>
                ) : null}

                {order.cancelReason ? (
                  <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    <span className="font-semibold">Alasan Pembatalan:</span> {order.cancelReason}
                  </p>
                ) : null}

                {/* Tombol Aksi Sesuai Status */}
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  {order.status === 'WAITING_FOR_PAYMENT' && order.paymentMethod === 'CASH' ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleConfirmCash(order.id)}
                      className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
                    >
                      {isBusy ? 'Memproses...' : 'Konfirmasi Pembayaran Tunai'}
                    </button>
                  ) : null}

                  {order.status === 'PENDING' ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingOrderId(order.id);
                          setRejectReason('');
                        }}
                        className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                      >
                        Tolak Pesanan
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAcceptOrder(order)}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                      >
                        {isBusy ? 'Memproses...' : 'Terima & Proses Pesanan'}
                      </button>
                    </>
                  ) : null}

                  {order.status === 'PREPARING' ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleAdvanceStatus(order)}
                      className="rounded-lg bg-kanpus-blue px-4 py-2 text-xs font-semibold text-white hover:bg-kanpus-navy disabled:opacity-60 cursor-pointer"
                    >
                      {isBusy
                        ? 'Memproses...'
                        : order.fulfillmentMethod === 'DELIVERY'
                          ? 'Kirim Pesanan ke Lokasi'
                          : 'Tandai Siap Diambil'}
                    </button>
                  ) : null}

                  {(order.status === 'READY_FOR_PICKUP' || order.status === 'ON_DELIVERY') ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleAdvanceStatus(order)}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                    >
                      {isBusy ? 'Memproses...' : 'Selesaikan Pesanan'}
                    </button>
                  ) : null}
                </div>

                {/* Form Input Alasan Tolak Pesanan */}
                {rejectingOrderId === order.id ? (
                  <div className="mt-3 rounded-lg border border-red-200 bg-red-50/60 p-3">
                    <label className="block text-xs font-semibold text-red-900">
                      Alasan Penolakan (Wajib diisi)
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Contoh: Stok ayam geprek habis"
                        className="flex-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setRejectingOrderId(null)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleConfirmReject(order.id)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {isBusy ? 'Menolak...' : 'Konfirmasi Tolak'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
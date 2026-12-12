'use client';

import { useMemo, useState } from 'react';
import {
  formatDateTimeID,
  formatRupiah,
  FulfillmentBadge,
  ORDER_STATUS_LABELS,
  OrderStatusBadge,
  PaymentStatusBadge,
} from '@/components/dashboard/DashboardComponents';
import { MOCK_ORDERS, MOCK_TENANTS } from '@/components/dashboard/mocks/dashboardMocks';
import { EmptyState } from '@/components/ui/StateViews';
import type { OrderDto, OrderStatus } from '@/types/api';

const PAGE_SIZE = 4;

export default function AdminOrdersPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [tenantFilter, setTenantFilter] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'totalAmount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);

  const filteredAndSortedOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = MOCK_ORDERS.filter((o) => {
      const matchSearch =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.tenant.name.toLowerCase().includes(q);
      const matchStatus = !statusFilter || o.status === statusFilter;
      const matchTenant = !tenantFilter || o.tenantId === tenantFilter;
      return matchSearch && matchStatus && matchTenant;
    });

    return [...filtered].sort((a, b) => {
      const cmp =
        sortBy === 'totalAmount'
          ? a.totalAmount - b.totalAmount
          : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [search, statusFilter, tenantFilter, sortBy, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = filteredAndSortedOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setTenantFilter('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">
          Manajemen Seluruh Pesanan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pantau seluruh pesanan mahasiswa lintas stand beserta rincian item dan pembayaran.
        </p>
      </div>

      {/* Kontrol Search, Filter & Sort */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Cari kode pesanan / pemesan..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none lg:col-span-2"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as OrderStatus | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="">Semua Status</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>

        <select
          value={tenantFilter}
          onChange={(e) => {
            setTenantFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="">Semua Stand</option>
          {MOCK_TENANTS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.boothCode} — {t.name}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':') as [
                'createdAt' | 'totalAmount',
                'asc' | 'desc',
              ];
              setSortBy(field);
              setSortOrder(order);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
          >
            <option value="createdAt:desc">Terbaru</option>
            <option value="createdAt:asc">Terlama</option>
            <option value="totalAmount:desc">Nominal Tertinggi</option>
            <option value="totalAmount:asc">Nominal Terendah</option>
          </select>
        </div>
      </div>

      {/* Tabel Pesanan */}
      {paginatedOrders.length === 0 ? (
        <EmptyState
          title="Pesanan Tidak Ditemukan"
          description="Tidak ada transaksi yang cocok dengan filter pencarian Anda."
          action={
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-lg bg-kanpus-blue px-4 py-2 text-xs font-semibold text-white hover:bg-kanpus-navy"
            >
              Reset Filter
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Kode Pesanan</th>
                  <th className="px-4 py-3">Stand</th>
                  <th className="px-4 py-3">Pemesan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Pembayaran</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-kanpus-navy">
                        {order.orderCode}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatDateTimeID(order.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-kanpus-blue">
                        {order.tenant.boothCode}
                      </span>{' '}
                      <span className="text-slate-700">{order.tenant.name}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{order.customerName}</td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge
                        method={order.paymentMethod}
                        status={order.paymentStatus}
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatRupiah(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-lg border border-kanpus-sky bg-kanpus-ice px-3 py-1.5 text-xs font-semibold text-kanpus-navy hover:bg-kanpus-blue hover:text-white"
                      >
                        Lihat Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kontrol Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 sm:flex-row">
            <p>
              Menampilkan <span className="font-semibold">{paginatedOrders.length}</span> dari{' '}
              <span className="font-semibold">{filteredAndSortedOrders.length}</span> pesanan
              (Halaman {currentPage} dari {totalPages})
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                ← Sebelumnya
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Berikutnya →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail Pesanan */}
      {selectedOrder ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-kanpus-blue">
                  {selectedOrder.orderCode}
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                  Detail Pesanan — {selectedOrder.tenant.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg px-2.5 py-1 text-sm font-bold text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <OrderStatusBadge status={selectedOrder.status} />
                <PaymentStatusBadge
                  method={selectedOrder.paymentMethod}
                  status={selectedOrder.paymentStatus}
                />
                <FulfillmentBadge method={selectedOrder.fulfillmentMethod} />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                <div>
                  <p className="text-slate-500">Nama Pemesan</p>
                  <p className="font-semibold text-slate-900">{selectedOrder.customerName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Waktu Pemesanan</p>
                  <p className="font-semibold text-slate-900">
                    {formatDateTimeID(selectedOrder.createdAt)}
                  </p>
                </div>
                {selectedOrder.deliveryLocation ? (
                  <div className="col-span-2">
                    <p className="text-slate-500">Lokasi Pengantaran</p>
                    <p className="font-semibold text-kanpus-navy">
                      {selectedOrder.deliveryLocation}
                    </p>
                  </div>
                ) : null}
                {selectedOrder.checkoutGroupId ? (
                  <div className="col-span-2">
                    <p className="text-slate-500">ID Grup Checkout Multi-Tenant</p>
                    <p className="font-mono font-semibold text-slate-700">
                      {selectedOrder.checkoutGroupId}
                    </p>
                  </div>
                ) : null}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500">Item Dipesan</h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between px-3.5 py-2.5">
                      <div>
                        <p className="font-medium text-slate-900">
                          {item.quantity}x {item.menuItemName}
                        </p>
                        {item.notes ? (
                          <p className="text-xs text-slate-500">Catatan: {item.notes}</p>
                        ) : null}
                      </div>
                      <p className="font-semibold text-slate-800">
                        {formatRupiah(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {selectedOrder.cancelReason ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <span className="font-bold">Alasan Pembatalan:</span> {selectedOrder.cancelReason}
                </div>
              ) : null}

              {selectedOrder.rating !== null ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-bold">Ulasan Pelanggan: {'★'.repeat(selectedOrder.rating)}</p>
                  {selectedOrder.reviewComment ? (
                    <p className="mt-1">&ldquo;{selectedOrder.reviewComment}&rdquo;</p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="font-semibold text-slate-600">Total Pembayaran</span>
                <span className="text-lg font-bold text-kanpus-navy">
                  {formatRupiah(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
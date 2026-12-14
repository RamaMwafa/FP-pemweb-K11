'use client';

import type { ReactNode } from 'react';
import type {
  FulfillmentMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Role,
} from '@/types/api';

// -----------------------------------------------------------------------------
// Formatters (Bahasa Indonesia)
// -----------------------------------------------------------------------------

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeID(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  WAITING_FOR_PAYMENT: 'Menunggu Pembayaran',
  PENDING: 'Menunggu Konfirmasi',
  PREPARING: 'Sedang Disiapkan',
  READY_FOR_PICKUP: 'Siap Diambil',
  ON_DELIVERY: 'Sedang Diantar',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  WAITING_FOR_PAYMENT: 'bg-amber-100 text-amber-800 border-amber-200',
  PENDING: 'bg-sky-100 text-sky-800 border-sky-200',
  PREPARING: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  READY_FOR_PICKUP: 'bg-teal-100 text-teal-800 border-teal-200',
  ON_DELIVERY: 'bg-purple-100 text-purple-800 border-purple-200',
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-red-100 text-red-800 border-red-200',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ORDER_STATUS_STYLES[status]}`}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Belum Dibayar',
  PAID: 'Lunas',
  REFUNDED: 'Dikembalikan (Refund)',
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  UNPAID: 'bg-amber-50 text-amber-700 border-amber-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REFUNDED: 'bg-slate-100 text-slate-700 border-slate-300',
};

export function PaymentStatusBadge({
  method,
  status,
}: {
  method: PaymentMethod;
  status: PaymentStatus;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${PAYMENT_STATUS_STYLES[status]}`}
    >
      <span className="font-bold">{method === 'CASH' ? 'Tunai' : 'QRIS'}</span>
      <span>•</span>
      <span>{PAYMENT_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function FulfillmentBadge({ method }: { method: FulfillmentMethod }) {
  const isDelivery = method === 'DELIVERY';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
        isDelivery
          ? 'bg-kanpus-ice text-kanpus-navy border border-kanpus-sky'
          : 'bg-slate-100 text-slate-700 border border-slate-200'
      }`}
    >
      {isDelivery ? 'Diantar ke Lokasi' : 'Ambil Sendiri'}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  const map: Record<Role, { label: string; style: string }> = {
    ADMIN: { label: 'Admin Kantin', style: 'bg-kanpus-navy text-white' },
    TENANT: { label: 'Pemilik Stand', style: 'bg-kanpus-blue text-white' },
    CUSTOMER: { label: 'Pelanggan', style: 'bg-slate-200 text-slate-800' },
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[role].style}`}>
      {map[role].label}
    </span>
  );
}

// -----------------------------------------------------------------------------
// Reusable Dashboard Layout & Metric Components
// -----------------------------------------------------------------------------

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: 'blue' | 'yellow' | 'green' | 'slate';
  icon?: ReactNode;
}

export function MetricCard({
  title,
  value,
  subtitle,
  accent = 'blue',
  icon,
}: MetricCardProps) {
  const borderAccent: Record<NonNullable<MetricCardProps['accent']>, string> = {
    blue: 'border-t-4 border-t-kanpus-blue',
    yellow: 'border-t-4 border-t-kanpus-yellow',
    green: 'border-t-4 border-t-emerald-500',
    slate: 'border-t-4 border-t-slate-400',
  };

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-xs ${borderAccent[accent]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-kanpus-muted">
          {title}
        </p>
        {icon ? <div className="text-kanpus-blue">{icon}</div> : null}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
    </div>
  );
}

interface AutoRefreshHeaderProps {
  title: string;
  description: string;
  lastUpdated: string;
  isAutoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  onManualRefresh: () => void;
  isRefreshing?: boolean;
  extraActions?: ReactNode;
}

export function AutoRefreshHeader({
  title,
  description,
  lastUpdated,
  isAutoRefresh,
  onToggleAutoRefresh,
  onManualRefresh,
  isRefreshing = false,
  extraActions,
}: AutoRefreshHeaderProps) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-kanpus-sky bg-kanpus-ice p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
        <p className="mt-2 text-xs text-slate-500">
          Pembaruan terakhir: <span className="font-medium text-slate-700">{lastUpdated}</span>
          {isAutoRefresh ? ' • Otomatis setiap 10 detik' : ' • Pembaruan otomatis dijeda'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {extraActions}
        <button
          type="button"
          onClick={onToggleAutoRefresh}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
            isAutoRefresh
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isAutoRefresh ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {isAutoRefresh ? 'Auto-Refresh: Aktif' : 'Auto-Refresh: Mati'}
        </button>

        <button
          type="button"
          onClick={onManualRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-lg bg-kanpus-blue px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-kanpus-navy disabled:opacity-60"
        >
          {isRefreshing ? 'Menyegarkan...' : 'Segarkan Sekarang'}
        </button>
      </div>
    </div>
  );
}
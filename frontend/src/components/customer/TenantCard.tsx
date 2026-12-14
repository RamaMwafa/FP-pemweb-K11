'use client';

import Link from 'next/link';
import type { TenantDto } from '@/types/api';
import { Badge } from './Badge';

interface TenantCardProps {
  tenant: TenantDto;
}

export function TenantCard({ tenant }: TenantCardProps) {
  const isOpenNow = tenant.isActive && tenant.isOpen;
  const isDisabled = !isOpenNow;
  const hasImage = Boolean(tenant.imageUrl && tenant.imageUrl.trim().length > 0);

  return (
    <Link
      href={`/tenants/${tenant.id}`}
      className={`group block overflow-hidden rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-100 transition hover:shadow-md ${
        isDisabled ? 'opacity-70 grayscale hover:opacity-90' : ''
      }`}
    >
      <div className="relative h-36 w-full overflow-hidden rounded-xl bg-slate-100">
        {hasImage ? (
          <img
            src={tenant.imageUrl!}
            alt={tenant.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            Foto Tenant
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <h3 className="line-clamp-1 font-bold text-foreground">{tenant.name}</h3>
        <Badge variant={isOpenNow ? 'green' : 'gray'}>
          {isOpenNow ? 'Buka' : 'Tutup'}
        </Badge>
      </div>

      <p className="mt-1 line-clamp-2 min-h-8 text-xs text-kanpus-muted">
        {tenant.description?.trim() || 'Tenant Kantin Pusat ITS'}
      </p>

      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-amber-500">
          ★ {tenant.averageRating !== null ? tenant.averageRating.toFixed(1) : 'Baru'}
        </span>
        <span className="text-kanpus-muted">
          {tenant.boothCode} • ({tenant.reviewCount} ulasan)
        </span>
      </div>

      <div
        className={`mt-3 block w-full rounded-full py-2 text-center text-xs font-bold transition ${
          isDisabled
            ? 'bg-slate-200 text-slate-600 group-hover:bg-slate-300'
            : 'bg-kanpus-yellow text-foreground group-hover:brightness-95'
        }`}
      >
        {isDisabled ? 'Stan Tutup' : 'Lihat Tenant →'}
      </div>
    </Link>
  );
}
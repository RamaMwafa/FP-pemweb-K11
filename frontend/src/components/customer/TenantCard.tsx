'use client';

import Link from 'next/link';
import type { Tenant } from '@/types/customer';
import { Badge } from './Badge';

interface TenantCardProps {
    tenant: Tenant;
}

export function TenantCard({ tenant }: TenantCardProps) {
  const isDisabled = !tenant.isOpen;
  const hasImage = tenant.imageUrl.trim().length > 0;

  return (
    <div
      className={`overflow-hidden rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-100 transition ${
        isDisabled ? 'cursor-not-allowed opacity-60 grayscale' : 'hover:shadow-md'
      }`}
    >
      <div className="relative h-36 w-full overflow-hidden rounded-xl bg-slate-100">
        {hasImage ? (
          <img
            src={tenant.imageUrl}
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
        <Badge variant={tenant.isOpen ? 'green' : 'gray'}>
          {tenant.isOpen ? 'Buka' : 'Tutup'}
        </Badge>
      </div>

      <p className="mt-1 line-clamp-2 min-h-8 text-xs text-kanpus-muted">
        {tenant.description.trim() || 'Tenant Kantin Pusat ITS'}
      </p>

      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-amber-500">★ {tenant.rating.toFixed(1)}</span>
        <span className="text-kanpus-muted">({tenant.reviewCount} ulasan)</span>
      </div>

      <Link
        href={isDisabled ? '#' : `/tenants/${tenant.id}`}
        aria-disabled={isDisabled}
        onClick={(e) => isDisabled && e.preventDefault()}
        className={`mt-3 block w-full rounded-full py-2 text-center text-xs font-bold transition ${
          isDisabled
            ? 'pointer-events-none bg-slate-200 text-slate-500'
            : 'bg-kanpus-yellow text-foreground hover:brightness-95'
        }`}
      >
        {isDisabled ? 'Stan Tutup' : 'Lihat Tenant →'}
      </Link>
    </div>
  );
}

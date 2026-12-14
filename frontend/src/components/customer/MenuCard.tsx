'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import type { MenuItemDto } from '@/types/api';

interface MenuCardProps {
  menu: MenuItemDto;
  onOrderClick?: (menu: MenuItemDto) => void;
}

const formatRupiah = (amount: number) =>
  `Rp ${amount.toLocaleString('id-ID')}`;

export function MenuCard({ menu, onOrderClick }: MenuCardProps) {
  const tenantOpen = menu.tenant.isActive && menu.tenant.isOpen;
  const isDisabled = !menu.isAvailable || !tenantOpen || menu.stock <= 0;
  const hasImage = Boolean(menu.imageUrl && menu.imageUrl.trim().length > 0);
  const { addItem } = useCart();

  const handleOrder = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isDisabled) return;

    addItem(menu, 1);
    onOrderClick?.(menu);
  };

  return (
    <div
      className={`overflow-hidden rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-100 transition ${
        isDisabled ? 'cursor-not-allowed opacity-60 grayscale' : 'hover:shadow-md'
      }`}
    >
      <Link
        href={isDisabled ? '#' : `/menu/${menu.id}`}
        aria-disabled={isDisabled}
        onClick={(e) => isDisabled && e.preventDefault()}
        className="block"
      >
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-slate-100">
          {hasImage ? (
            <img
              src={menu.imageUrl!}
              alt={menu.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
              Foto Menu
            </div>
          )}
          {isDisabled && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-semibold text-white">
              {!tenantOpen ? 'Stan Tutup' : 'Habis'}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-bold text-foreground">{menu.name}</h3>
          <span className="shrink-0 text-sm font-semibold text-foreground">
            {formatRupiah(menu.price)}
          </span>
        </div>

        <p className="mt-0.5 text-xs text-kanpus-muted">
          📍 {menu.tenant.name} ({menu.tenant.boothCode})
        </p>
      </Link>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-kanpus-muted">
          {menu.category.name} • Stok {menu.stock}
        </span>

        <button
          type="button"
          disabled={isDisabled}
          onClick={handleOrder}
          className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-200 text-slate-500'
              : 'cursor-pointer bg-kanpus-yellow text-foreground hover:opacity-75 active:scale-95'
          }`}
        >
          {isDisabled ? 'Tidak Tersedia' : '+ Pesan'}
        </button>
      </div>
    </div>
  );
}
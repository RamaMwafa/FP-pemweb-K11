'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface MobileDrawerProps {
    isOpen: boolean;
    onClose: () => void;
}

const NAV_ITEMS = [
  { href: '/', label: 'Beranda' },
  { href: '/menu', label: 'Menu' },
  { href: '/tenants', label: 'Tenant' },
  { href: '/orders', label: 'Pesanan' }, 
]

export function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
    const pathname = usePathname();
    if(!isOpen) return null;

     return (
        <div className="fixed inset-0 z-50 flex">
        <div
            className="fixed inset-0 bg-black/40 transition-opacity"
            onClick={onClose}
            aria-hidden="true"
        />

        <aside className="relative z-10 flex h-full w-64 flex-col bg-kanpus-blue px-6 py-6 text-white shadow-xl">
            <div className="flex justify-end">
                <button
                type="button"
                onClick={onClose}
                aria-label="Tutup menu"
                className="rounded-lg p-1.5 text-white hover:bg-white/15"
            >
                <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                </button>
            </div>

            <nav className="mt-8 flex flex-col gap-3">
                {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                    <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center gap-4 rounded-xl px-4 py-3 text-lg font-semibold transition ${
                    active ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/10'
                    }`}
                    >
                    <span>{item.label}</span>
                    </Link>
                );
                })}
            </nav>
      </aside>
        </div>
    );
}
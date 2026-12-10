'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MobileDrawer } from './MobileDrawer';

interface NavbarProps {
    cartCount?: number;
}

export function Navbar({ cartCount = 0 }: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-kanpus-blue text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka navigasi"
              className="rounded-lg p-1.5 hover:bg-white/15"
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link href="/" className="flex items-center">
                <img
                    src="/images/1.png"
                    alt="logo kanpus ITS"
                    className="h-9 w-auto object-contain"
                />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/cart"
              aria-label="Keranjang Belanja"
              className="relative rounded-full p-2 hover:bg-white/15"
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 5h12m-9 3a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z"
                />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-kanpus-yellow px-1 text-[11px] font-bold text-foreground">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              href="/login"
              aria-label="Masuk atau Profil"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-kanpus-blue shadow-sm hover:bg-slate-100"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5z" />
              </svg>
            </Link>
          </div>
        </div>
      </header>

      <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { MobileDrawer } from './MobileDrawer';

interface NavbarProps {
  cartCount?: number;
}

export function Navbar({ cartCount = 0 }: NavbarProps) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { totalItems } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const badgeCount = totalItems > 0 ? totalItems : cartCount;

  const panelLink =
    user?.role === 'ADMIN'
      ? { href: '/admin', label: 'Panel Admin' }
      : user?.role === 'TENANT'
        ? { href: '/tenant', label: 'Panel Tenant' }
        : null;

  return (
    <>
      <header className="sticky top-0 z-40 h-20 bg-kanpus-blue text-white shadow-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
              className="rounded-lg p-1.5 hover:bg-white/10 cursor-pointer"
            >
              <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>

            <Link href="/" className="flex items-center overflow-hidden">
              <img
                src="/images/2.png"
                alt="logo kanpus ITS"
                className="h-32 w-auto -my-4 object-contain"
              />
            </Link>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {panelLink && (
              <Link
                href={panelLink.href}
                className="hidden sm:inline-flex items-center rounded-full bg-kanpus-yellow px-3 py-1 text-xs font-bold text-kanpus-navy transition hover:brightness-95"
              >
                {panelLink.label}
              </Link>
            )}

            <Link
              href="/cart"
              aria-label="Keranjang Belanja"
              className="relative rounded-full p-1.5 hover:bg-white/10"
            >
              <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.25 3a.75.75 0 0 0 0 1.5h1.386c.17 0 .318.114.362.278l2.558 9.592a3.752 3.752 0 0 0-2.806 3.63c0 .414.336.75.75.75h15.75a.75.75 0 0 0 0-1.5H5.378A2.25 2.25 0 0 1 7.5 15h11.218a.75.75 0 0 0 .674-.421 60.358 60.358 0 0 0 2.96-7.228.75.75 0 0 0-.525-.965A60.864 60.864 0 0 0 5.68 4.509l-.232-.867A1.875 1.875 0 0 0 3.636 3H2.25ZM6 20.25a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Zm10.5 0a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0Z" />
              </svg>
              {badgeCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-kanpus-yellow px-1 text-xs font-bold text-kanpus-navy">
                  {badgeCount}
                </span>
              )}
            </Link>

            {isAuthenticated && user ? (
              <div className="flex items-center gap-2.5">
                <span className="hidden sm:inline text-sm font-semibold text-white">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push('/login');
                  }}
                  className="rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                aria-label="Profil"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-kanpus-muted transition hover:opacity-90"
              >
                <svg className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor">
                  <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z" clipRule="evenodd" />
                </svg>
              </Link>
            )}
          </div>
        </div>
      </header>

      <Suspense fallback={null}>
        <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      </Suspense>
    </>
  );
}

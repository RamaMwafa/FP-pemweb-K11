'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MenuCard } from '@/components/customer/MenuCard';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { useAuth } from '@/context/AuthContext';
import { ApiError, categoriesApi, menusApi } from '@/lib/api';
import type { CategoryDto, MenuItemDto } from '@/types/api';

function getCategoryImage(slug: string): string {
  switch (slug.toLowerCase()) {
    case 'minuman':
    case 'drinks':
      return '/images/categories/drinks.png';
    case 'makanan-berat':
    case 'indonesian':
      return '/images/categories/indonesian.png';
    case 'paket-hemat':
    case 'international':
      return '/images/categories/international.png';
    case 'camilan':
    case 'snacks':
      return '/images/categories/snacks.png';
    default:
      return '/images/categories/desserts.png';
  }
}

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [featuredMenus, setFeaturedMenus] = useState<MenuItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const categorySliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      try {
        const [cats, menusRes] = await Promise.all([
          categoriesApi.list(),
          menusApi.list({
            onlyAvailable: true,
            limit: 4,
            sortBy: 'createdAt',
            sortOrder: 'desc',
          }),
        ]);
        if (active) {
          setCategories(cats);
          setFeaturedMenus(menusRes.data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat katalog Kantin Pusat ITS.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadHomeData();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  function slideCategories(direction: 'left' | 'right') {
    if (!categorySliderRef.current) return;
    const scrollAmount = 220;
    categorySliderRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  }

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/menu?q=${encodeURIComponent(q)}` : '/menu');
  }

  function handleRetry() {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }

  return (
    <div className="space-y-10 pb-12">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden rounded-2xl bg-kanpus-ice px-6 py-14 text-center shadow-sm border border-kanpus-sky/60">
        <img
          src="/images/kanpus-hero.png"
          alt="Foto Kantin Pusat ITS"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-kanpus-ice/60" />

        <div className="relative z-10">
          <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
            {user ? `Hai, ${user.name}!` : 'Hai, Pelanggan!'}
          </h1>
          <p className="mt-1 text-sm sm:text-base font-semibold text-black/80">
            Mau makan apa hari ini?
          </p>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-5 flex max-w-md items-center rounded-full bg-white px-4 py-2 shadow-md border border-kanpus-sky/50 focus-within:ring-2 focus-within:ring-kanpus-blue"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu di sini..."
              className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Cari menu"
              className="ml-2 text-kanpus-navy hover:text-kanpus-blue cursor-pointer"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="black"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 5.64 5.64a7.5 7.5 0 0 0 11.01 11.01Z"
                />
              </svg>
            </button>
          </form>
        </div>
      </section>

      {/* 2. Kategori (Sliding) */}
      {categories.length > 0 && (
        <section className="flex items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => slideCategories('left')}
            aria-label="Geser kategori ke kiri"
            className="shrink-0 p-1 text-kanpus-yellow transition hover:scale-110 active:scale-95 cursor-pointer"
          >
            <svg className="h-12 w-7" fill="currentColor" viewBox="0 0 24 40">
              <polygon points="20,2 2,20 20,38" />
            </svg>
          </button>

          <div
            ref={categorySliderRef}
            className="flex w-full max-w-2xl gap-3 sm:gap-4 overflow-x-hidden scroll-smooth py-1 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none' }}
          >
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/menu?categoryId=${encodeURIComponent(cat.id)}`}
                className="flex w-28 sm:w-32 h-44 sm:h-48 shrink-0 flex-col items-center justify-center gap-3 rounded-2xl bg-white px-3 py-4 shadow-sm border border-kanpus-sky/40 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <img
                  src={getCategoryImage(cat.slug)}
                  alt={cat.name}
                  className="h-20 w-20 rounded-xl object-contain"
                />
                <span className="text-center text-xs sm:text-sm font-semibold text-kanpus-navy">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={() => slideCategories('right')}
            aria-label="Geser kategori ke kanan"
            className="shrink-0 p-1 text-kanpus-yellow transition hover:scale-110 active:scale-95 cursor-pointer"
          >
            <svg className="h-12 w-7" fill="currentColor" viewBox="0 0 24 40">
              <polygon points="4,2 22,20 4,38" />
            </svg>
          </button>
        </section>
      )}

      {/* 3. Rekomendasi Kantin */}
      <section>
        <h2 className="mb-4 text-xl font-bold text-kanpus-navy">
          Rekomendasi Kantin
        </h2>

        {loading ? (
          <LoadingState label="Memuat rekomendasi menu..." />
        ) : error ? (
          <ErrorBanner message={error} onRetry={handleRetry} />
        ) : featuredMenus.length === 0 ? (
          <EmptyState
            title="Belum ada menu tersedia"
            description="Cek kembali beberapa saat lagi atau lihat daftar tenant."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {featuredMenus.map((menu) => (
              <MenuCard key={menu.id} menu={menu} />
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-center">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-black shadow-sm transition hover:brightness-95"
          >
            Lihat semua menu →
          </Link>
        </div>
      </section>

      {/* 4. Jelajahi Tenant */}
      <section className="flex flex-col sm:flex-row items-center justify-center gap-6 rounded-2xl bg-white p-7 shadow-sm border border-kanpus-sky/40 text-center sm:text-left">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-kanpus-ice text-kanpus-blue">
          <svg
            className="h-12 w-12"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 9.75 4.5 4.5h15L21 9.75M3 9.75v.75a2.25 2.25 0 0 0 4.5 0v-.75m-4.5 0h4.5m0 0v.75a2.25 2.25 0 0 0 4.5 0v-.75m-4.5 0h4.5m0 0v.75a2.25 2.25 0 0 0 4.5 0v-.75m-4.5 0h4.5m0 0v.75a2.25 2.25 0 0 0 4.5 0v-.75M4.5 12.75V19.5h15v-6.75M9.75 19.5v-4.5h4.5v4.5"
            />
          </svg>
        </div>

        <div>
          <h2 className="text-xl font-bold text-kanpus-navy">
            Jelajahi Tenant Kami!
          </h2>
          <p className="mt-1 max-w-md text-sm text-kanpus-muted">
            Kenali dan cari makanan dan minuman lewat tenant yang ada di Kantin
            Pusat ITS.
          </p>
          <Link
            href="/tenants"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-kanpus-yellow px-6 py-2.5 text-sm font-semibold text-black shadow-sm transition hover:brightness-95"
          >
            Lihat semua tenant →
          </Link>
        </div>
      </section>
    </div>
  );
}


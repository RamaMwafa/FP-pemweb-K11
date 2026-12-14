'use client';

import { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MenuCard } from '@/components/customer/MenuCard';
import { MOCK_MENUS } from '@/lib/mockCustomer';
import type { MenuCategory } from '@/types/customer';

type CategoryOption = {
    label: string;
    value: MenuCategory | 'ALL';
}

type SortOption = 'rating' | 'price-asc' | 'price-desc';

const CATEGORY_OPTIONS: CategoryOption[] = [
    { label: 'Semua', value: 'ALL'},
    { label: 'Minuman', value: 'Drinks'},
    { label: 'Nusantara', value: 'Indonesian'},
    { label: 'Internasional', value: 'International'},
    { label: 'Hidangan Manis', value: 'Desserts'},
    { label: 'Camilan', value: 'Snacks'},
]

const VALID_CATEGORIES = new Set<MenuCategory>([
    'Drinks', 'Indonesian', 'International', 'Desserts', 'Snacks',
]);

function MenuPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const paramCategory = searchParams.get('category');
  const initialCategory: MenuCategory | 'ALL' =
    paramCategory && VALID_CATEGORIES.has(paramCategory as MenuCategory)
      ? (paramCategory as MenuCategory)
      : 'ALL';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'ALL'>(
    initialCategory
  );
  const [sortBy, setSortBy] = useState<SortOption>('rating');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  function handleCategoryChange(category: MenuCategory | 'ALL') {
    setSelectedCategory(category);
    const params = new URLSearchParams(searchParams.toString());
    if (category === 'ALL') {
      params.delete('category');
    } else {
      params.set('category', category);
    }
    const qs = params.toString();
    router.replace(qs ? `/menu?${qs}` : '/menu', { scroll: false });
  }

  function handleResetFilters() {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSortBy('rating');
    setOnlyAvailable(false);
    router.replace('/menu', { scroll: false });
  }

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return [...MOCK_MENUS]
      .filter((item) => {
        const matchCategory =
          selectedCategory === 'ALL' || item.category === selectedCategory;

        const matchQuery =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.tenantName.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q);

        const matchAvailability =
          !onlyAvailable ||
          (item.isAvailable && item.tenantIsOpen && item.stock > 0);

        return matchCategory && matchQuery && matchAvailability;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        return b.rating - a.rating;
      });
  }, [searchQuery, selectedCategory, sortBy, onlyAvailable]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Search */}
      <section className="rounded-2xl bg-gradient-to-br from-kanpus-sky via-kanpus-ice to-white px-6 py-8 text-center shadow-sm border border-kanpus-sky/60">
        <h1 className="text-2xl sm:text-3xl font-bold text-kanpus-navy">
          Daftar Menu
        </h1>
        <p className="mt-1 text-s text-black/80">
          Temukan makanan dan minuman favoritmu di Kantin Pusat ITS.
        </p>

        <div className="mx-auto mt-5 flex max-w-lg items-center rounded-full bg-white px-4 py-2.5 shadow-sm border border-kanpus-sky/50 focus-within:ring-2 focus-within:ring-kanpus-blue">
          <svg
            className="mr-2.5 h-5 w-5 shrink-0 text-kanpus-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-4.35-4.35m0 0A7.5 7.5 0 1 0 5.64 5.64a7.5 7.5 0 0 0 11.01 11.01Z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama menu atau tenant..."
            className="w-full bg-transparent text-center text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="ml-2 text-xs font-semibold text-kanpus-muted hover:text-kanpus-navy cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </section>

      {/* Filter Kategori + Sort */}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((cat) => {
            const isActive = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => handleCategoryChange(cat.value)}
                className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-kanpus-yellow text-black shadow-sm'
                    : 'bg-white text-black border border-kanpus-sky/60 hover:bg-kanpus-ice'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-sm text-kanpus-muted">
            Menampilkan{' '}
            <span className="font-semibold text-kanpus-navy">
              {filteredMenus.length}
            </span>{' '}
            menu
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs sm:text-sm text-kanpus-navy cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-4 w-4 rounded accent-kanpus-blue cursor-pointer"
              />
              Hanya yang tersedia
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan menu"
              className="rounded-xl border border-kanpus-sky/60 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-black focus:border-kanpus-blue focus:outline-none cursor-pointer"
            >
              <option value="rating">Rating Tertinggi</option>
              <option value="price-asc">Harga Termurah</option>
              <option value="price-desc">Harga Termahal</option>
            </select>
          </div>
        </div>
      </section>

      {/* Grid Menu */}
      {filteredMenus.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredMenus.map((menu) => (
            <MenuCard key={menu.id} menu={menu} />
          ))}
        </section>
      ) : (
        <section className="rounded-2xl bg-white px-6 py-12 text-center shadow-sm border border-kanpus-sky/40">
          <p className="text-base font-semibold text-kanpus-navy">
            Menu tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-kanpus-muted">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-full bg-kanpus-yellow px-5 py-2 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95 cursor-pointer"
          >
            Reset Filter
          </button>
        </section>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-kanpus-muted">
          Memuat daftar menu...
        </div>
      }
    >
      <MenuPageContent />
    </Suspense>
  );
}
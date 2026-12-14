'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MenuCard } from '@/components/customer/MenuCard';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { ApiError, categoriesApi, menusApi, tagsApi } from '@/lib/api';
import type {
  CategoryDto,
  MenuItemDto,
  MenuListParams,
  PaginationMeta,
  TagDto,
} from '@/types/api';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'name-asc';

const PAGE_LIMIT = 8;

function getSortParams(sortOption: SortOption): Pick<MenuListParams, 'sortBy' | 'sortOrder'> {
  switch (sortOption) {
    case 'price-asc':
      return { sortBy: 'price', sortOrder: 'asc' };
    case 'price-desc':
      return { sortBy: 'price', sortOrder: 'desc' };
    case 'name-asc':
      return { sortBy: 'name', sortOrder: 'asc' };
    default:
      return { sortBy: 'createdAt', sortOrder: 'desc' };
  }
}

function MenuPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialCategoryId = searchParams.get('categoryId') ?? 'ALL';

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategoryId, setSelectedCategoryId] = useState(initialCategoryId);
  const [selectedTagId, setSelectedTagId] = useState('ALL');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [tags, setTags] = useState<TagDto[]>([]);
  const [menus, setMenus] = useState<MenuItemDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadLookups() {
      try {
        const [cats, tagList] = await Promise.all([
          categoriesApi.list(),
          tagsApi.list(),
        ]);
        if (active) {
          setCategories(cats);
          setTags(tagList);
        }
      } catch {
        // Biarkan daftar menu tetap tampil walau dropdown lookup gagal dimuat
      }
    }

    void loadLookups();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const { sortBy, sortOrder } = getSortParams(sortOption);

    async function loadMenus() {
      try {
        const res = await menusApi.list({
          search: searchQuery.trim() || undefined,
          categoryId: selectedCategoryId !== 'ALL' ? selectedCategoryId : undefined,
          tagId: selectedTagId !== 'ALL' ? selectedTagId : undefined,
          onlyAvailable: onlyAvailable ? true : undefined,
          sortBy,
          sortOrder,
          page,
          limit: PAGE_LIMIT,
        });
        if (active) {
          setMenus(res.data);
          setMeta(res.meta);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat daftar menu dari server.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadMenus();

    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategoryId, selectedTagId, onlyAvailable, sortOption, page, reloadTick]);

  function handleSearchChange(value: string) {
    setLoading(true);
    setPage(1);
    setSearchQuery(value);
  }

  function handleCategoryChange(categoryId: string) {
    setLoading(true);
    setPage(1);
    setSelectedCategoryId(categoryId);

    const params = new URLSearchParams(searchParams.toString());
    if (categoryId === 'ALL') {
      params.delete('categoryId');
    } else {
      params.set('categoryId', categoryId);
    }
    const qs = params.toString();
    router.replace(qs ? `/menu?${qs}` : '/menu', { scroll: false });
  }

  function handleTagChange(tagId: string) {
    setLoading(true);
    setPage(1);
    setSelectedTagId(tagId);
  }

  function handleOnlyAvailableChange(checked: boolean) {
    setLoading(true);
    setPage(1);
    setOnlyAvailable(checked);
  }

  function handleSortChange(nextSort: SortOption) {
    setLoading(true);
    setPage(1);
    setSortOption(nextSort);
  }

  function handlePageChange(nextPage: number) {
    setLoading(true);
    setPage(nextPage);
  }

  function handleResetFilters() {
    setLoading(true);
    setSearchQuery('');
    setSelectedCategoryId('ALL');
    setSelectedTagId('ALL');
    setSortOption('newest');
    setOnlyAvailable(false);
    setPage(1);
    router.replace('/menu', { scroll: false });
  }

  function handleRetry() {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  }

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
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari nama menu atau deskripsi..."
            className="w-full bg-transparent text-left text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Hapus pencarian"
              className="ml-2 text-xs font-semibold text-kanpus-muted hover:text-kanpus-navy cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </section>

      {/* Filter Kategori + Tag + Sort */}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryChange('ALL')}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
              selectedCategoryId === 'ALL'
                ? 'bg-kanpus-yellow text-black shadow-sm'
                : 'bg-white text-black border border-kanpus-sky/60 hover:bg-kanpus-ice'
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => {
            const isActive = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-kanpus-yellow text-black shadow-sm'
                    : 'bg-white text-black border border-kanpus-sky/60 hover:bg-kanpus-ice'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-sm text-kanpus-muted">
            Menampilkan{' '}
            <span className="font-semibold text-kanpus-navy">
              {menus.length}
            </span>{' '}
            dari{' '}
            <span className="font-semibold text-kanpus-navy">
              {meta?.total ?? menus.length}
            </span>{' '}
            menu
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs sm:text-sm text-kanpus-navy cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => handleOnlyAvailableChange(e.target.checked)}
                className="h-4 w-4 rounded accent-kanpus-blue cursor-pointer"
              />
              Hanya yang tersedia
            </label>

            <select
              value={selectedTagId}
              onChange={(e) => handleTagChange(e.target.value)}
              aria-label="Filter tag menu"
              className="rounded-xl border border-kanpus-sky/60 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-black focus:border-kanpus-blue focus:outline-none cursor-pointer"
            >
              <option value="ALL">Semua Tag</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>

            <select
              value={sortOption}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              aria-label="Urutkan menu"
              className="rounded-xl border border-kanpus-sky/60 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-black focus:border-kanpus-blue focus:outline-none cursor-pointer"
            >
              <option value="newest">Terbaru</option>
              <option value="price-asc">Harga Termurah</option>
              <option value="price-desc">Harga Termahal</option>
              <option value="name-asc">Nama A–Z</option>
            </select>
          </div>
        </div>
      </section>

      {/* Grid Menu */}
      {loading ? (
        <LoadingState label="Memuat daftar menu..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={handleRetry} />
      ) : menus.length > 0 ? (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {menus.map((menu) => (
              <MenuCard key={menu.id} menu={menu} />
            ))}
          </section>

          {meta && meta.totalPages > 1 && (
            <section className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={!meta.hasPrevPage}
                onClick={() => handlePageChange(page - 1)}
                className="rounded-full border border-kanpus-sky/60 bg-white px-4 py-1.5 text-xs font-semibold text-kanpus-navy transition hover:bg-kanpus-ice disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                ← Sebelumnya
              </button>
              <span className="text-xs font-semibold text-kanpus-muted">
                Halaman {meta.page} / {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={!meta.hasNextPage}
                onClick={() => handlePageChange(page + 1)}
                className="rounded-full border border-kanpus-sky/60 bg-white px-4 py-1.5 text-xs font-semibold text-kanpus-navy transition hover:bg-kanpus-ice disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Berikutnya →
              </button>
            </section>
          )}
        </>
      ) : (
        <EmptyState
          title="Menu tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau pilih kategori/tag lain."
          action={
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-full bg-kanpus-yellow px-5 py-2 text-sm font-semibold text-kanpus-navy shadow-sm transition hover:brightness-95 cursor-pointer"
            >
              Reset Filter
            </button>
          }
        />
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={<LoadingState label="Memuat daftar menu..." />}
    >
      <MenuPageContent />
    </Suspense>
  );
}
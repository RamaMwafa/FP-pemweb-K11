'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { formatRupiah } from '@/components/dashboard/DashboardComponents';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/ui/StateViews';
import { useAuth } from '@/context/AuthContext';
import { ApiError, categoriesApi, menusApi, tagsApi } from '@/lib/api';
import type { CategoryDto, MenuItemDto, TagDto } from '@/types/api';

export default function TenantMenusPage() {
  const { user } = useAuth();
  const [menus, setMenus] = useState<MenuItemDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [tags, setTags] = useState<TagDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyMenuId, setBusyMenuId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // State Form Tambah / Edit Menu
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('15000');
  const [stock, setStock] = useState('10');
  const [isAvailable, setIsAvailable] = useState(true);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user?.tenantId) return;

    let active = true;
    const tenantId = user.tenantId;

    async function loadInitialData() {
      try {
        const [cats, tagList, menusRes] = await Promise.all([
          categoriesApi.list(),
          tagsApi.list(),
          menusApi.list({
            tenantId,
            limit: 100,
            sortBy: 'createdAt',
            sortOrder: 'desc',
          }),
        ]);

        if (active) {
          setCategories(cats);
          setTags(tagList);
          setMenus(menusRes.data);
          setCategoryId((prev) => prev || cats[0]?.id || '');
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err instanceof ApiError
              ? err.message
              : 'Gagal memuat daftar menu dan kategori.'
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, [user?.tenantId, reloadTick]);

  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      const matchSearch =
        !search.trim() || m.name.toLowerCase().includes(search.toLowerCase());
      const matchCategory = !categoryFilter || m.categoryId === categoryFilter;
      return matchSearch && matchCategory;
    });
  }, [menus, search, categoryFilter]);

  const openCreateForm = () => {
    setEditingId(null);
    setName('');
    setCategoryId(categories[0]?.id ?? '');
    setPrice('15000');
    setStock('10');
    setIsAvailable(true);
    setDescription('');
    setImageUrl('');
    setSelectedTagIds([]);
    setErrorMessage(null);
    setIsFormOpen(true);
  };

  const openEditForm = (item: MenuItemDto) => {
    setEditingId(item.id);
    setName(item.name);
    setCategoryId(item.categoryId);
    setPrice(String(item.price));
    setStock(String(item.stock));
    setIsAvailable(item.isAvailable);
    setDescription(item.description ?? '');
    setImageUrl(item.imageUrl ?? '');
    setSelectedTagIds(item.tags.map((t) => t.id));
    setErrorMessage(null);
    setIsFormOpen(true);
  };

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!name.trim()) {
      setErrorMessage('Nama menu wajib diisi.');
      return;
    }
    if (!categoryId) {
      setErrorMessage('Kategori menu wajib dipilih.');
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice <= 0) {
      setErrorMessage('Harga menu harus berupa angka bulat lebih dari Rp 0.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setErrorMessage('Stok menu harus berupa bilangan bulat 0 atau lebih.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        const updated = await menusApi.update(editingId, {
          categoryId,
          name: name.trim(),
          price: parsedPrice,
          stock: parsedStock,
          isAvailable: parsedStock > 0 ? isAvailable : false,
          description: description.trim() || null,
          imageUrl: imageUrl.trim() || null,
          tagIds: selectedTagIds,
        });
        setMenus((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setSuccessMessage(`Menu "${updated.name}" berhasil diperbarui.`);
      } else {
        const created = await menusApi.create({
          categoryId,
          name: name.trim(),
          price: parsedPrice,
          stock: parsedStock,
          isAvailable: parsedStock > 0 ? isAvailable : false,
          description: description.trim() || undefined,
          imageUrl: imageUrl.trim() || undefined,
          tagIds: selectedTagIds,
        });
        setMenus((prev) => [created, ...prev]);
        setSuccessMessage(`Menu baru "${created.name}" berhasil ditambahkan.`);
      }

      setIsFormOpen(false);
      setEditingId(null);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Gagal menyimpan data menu.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAvailability = async (item: MenuItemDto) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!item.isAvailable && item.stock <= 0) {
      setErrorMessage(
        `Tidak dapat mengaktifkan "${item.name}" karena stok masih 0. Ubah stok terlebih dahulu.`
      );
      return;
    }

    setBusyMenuId(item.id);
    try {
      const updated = await menusApi.update(item.id, {
        isAvailable: !item.isAvailable,
      });
      setMenus((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setSuccessMessage(
        `Menu "${updated.name}" ${updated.isAvailable ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Gagal mengubah ketersediaan menu.'
      );
    } finally {
      setBusyMenuId(null);
    }
  };

  const handleDeleteMenu = async (item: MenuItemDto) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setBusyMenuId(item.id);

    try {
      const res = await menusApi.remove(item.id);
      if (res.deleted) {
        setMenus((prev) => prev.filter((m) => m.id !== item.id));
      } else if (res.softDisabled && res.item) {
        setMenus((prev) =>
          prev.map((m) => (m.id === item.id ? res.item! : m))
        );
      }
      setSuccessMessage(res.message);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Gagal menghapus menu.'
      );
    } finally {
      setBusyMenuId(null);
    }
  };

  if (isLoading) {
    return <LoadingState label="Memuat daftar menu stand..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-kanpus-navy sm:text-2xl">Kelola Menu Saya</h1>
          <p className="mt-1 text-sm text-slate-600">
            Atur daftar makanan/minuman, jumlah stok harian, kategori, tag, dan ketersediaan menu.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="self-start rounded-lg bg-kanpus-blue px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-kanpus-navy cursor-pointer"
        >
          + Tambah Menu Baru
        </button>
      </div>

      {errorMessage ? (
        <ErrorBanner
          message={errorMessage}
          onRetry={() => {
            setIsLoading(true);
            setErrorMessage(null);
            setReloadTick((t) => t + 1);
          }}
        />
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800"
        >
          {successMessage}
        </div>
      ) : null}

      {/* Form Tambah / Edit Menu */}
      {isFormOpen ? (
        <form
          onSubmit={handleSubmitForm}
          className="space-y-4 rounded-xl border border-kanpus-sky bg-kanpus-ice/60 p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-kanpus-navy">
              {editingId ? 'Edit Detail Menu' : 'Tambah Menu Baru'}
            </h2>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Tutup ✕
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="menu-name" className="block text-xs font-semibold text-slate-700">
                Nama Menu *
              </label>
              <input
                id="menu-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Nasi Ayam Geprek Sambal Ijo"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="menu-category" className="block text-xs font-semibold text-slate-700">
                Kategori *
              </label>
              <select
                id="menu-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="menu-price" className="block text-xs font-semibold text-slate-700">
                Harga (Rp) *
              </label>
              <input
                id="menu-price"
                type="number"
                min={500}
                step={500}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="menu-stock" className="block text-xs font-semibold text-slate-700">
                Stok Porsi *
              </label>
              <input
                id="menu-stock"
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Tag Menu (Bisa pilih lebih dari satu)
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((tag) => {
                const checked = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      checked
                        ? 'border-kanpus-blue bg-kanpus-blue text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {checked ? '✓ ' : '+ '}
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="menu-desc" className="block text-xs font-semibold text-slate-700">
                Deskripsi Menu
              </label>
              <input
                id="menu-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Keterangan singkat komposisi menu"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="menu-image" className="block text-xs font-semibold text-slate-700">
                URL Gambar Menu (Opsional)
              </label>
              <input
                id="menu-image"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/menu.jpg"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-kanpus-blue"
              />
              Menu Tersedia untuk Dipesan (`isAvailable`)
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsFormOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-kanpus-blue px-5 py-2 text-xs font-semibold text-white hover:bg-kanpus-navy disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan'
                    : 'Simpan Menu'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Filter & Pencarian Menu */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama menu..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-kanpus-blue focus:outline-none"
        >
          <option value="">Semua Kategori</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Daftar Menu */}
      {filteredMenus.length === 0 ? (
        <EmptyState
          title="Menu Tidak Ditemukan"
          description="Belum ada menu yang sesuai dengan kata kunci atau kategori yang dipilih."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMenus.map((item) => {
            const isOutOfStock = !item.isAvailable || item.stock <= 0;
            const isBusy = busyMenuId === item.id;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border p-5 shadow-xs transition ${
                  isOutOfStock
                    ? 'border-slate-200 bg-slate-100/80 opacity-80'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-kanpus-ice px-2 py-0.5 text-xs font-semibold text-kanpus-navy">
                      {item.category.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        isOutOfStock
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isOutOfStock ? 'Habis / Nonaktif' : `Stok: ${item.stock}`}
                    </span>
                  </div>

                  <h2 className="mt-2.5 text-base font-bold text-slate-900">{item.name}</h2>
                  <p className="mt-1 text-sm font-bold text-kanpus-blue">
                    {formatRupiah(item.price)}
                  </p>
                  {item.description ? (
                    <p className="mt-1.5 text-xs text-slate-600">{item.description}</p>
                  ) : null}

                  {item.tags.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleAvailability(item)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60 cursor-pointer ${
                      item.isAvailable
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    }`}
                  >
                    {item.isAvailable ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditForm(item)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteMenu(item)}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
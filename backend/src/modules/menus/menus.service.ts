import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/errorHandler";
import { buildPaginationMeta, parseListQuery } from "../../utils/pagination";

const menuInclude = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  tags: {
    include: {
      tag: {
        select: { id: true, name: true, slug: true },
      },
    },
  },
  tenant: {
    select: {
      id: true,
      name: true,
      boothCode: true,
      isActive: true,
      isOpen: true,
    },
  },
} satisfies Prisma.MenuItemInclude;

type MenuWithRelations = Prisma.MenuItemGetPayload<{ include: typeof menuInclude }>;

function mapMenuItemDto(item: MenuWithRelations) {
  return {
    id: item.id,
    tenantId: item.tenantId,
    categoryId: item.categoryId,
    name: item.name,
    description: item.description,
    price: item.price,
    stock: item.stock,
    isAvailable: item.isAvailable,
    imageUrl: item.imageUrl,
    category: item.category,
    tags: item.tags.map((mt) => mt.tag),
    tenant: item.tenant,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

function normalizeTagIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const cleaned = raw.filter((id): id is string => typeof id === "string" && id.trim().length > 0);
  return Array.from(new Set(cleaned.map((id) => id.trim())));
}

function parseNonNegativeInt(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isInteger(raw) && raw >= 0 ? raw : null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

async function assertTagsExist(tagIds: string[]) {
  if (tagIds.length === 0) return;
  const found = await prisma.tag.findMany({
    where: { id: { in: tagIds } },
    select: { id: true },
  });
  if (found.length !== tagIds.length) {
    throw new AppError(400, "Satu atau lebih tag tidak valid", "INVALID_TAG_IDS");
  }
}

export async function listMenus(query: Record<string, unknown>) {
  const { search, sortBy, sortOrder, page, limit, skip } = parseListQuery(query, {
    allowedSortFields: ["name", "price", "stock", "createdAt"] as const,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
  });

  const tenantId = typeof query.tenantId === "string" && query.tenantId.trim() ? query.tenantId.trim() : undefined;
  const categoryId = typeof query.categoryId === "string" && query.categoryId.trim() ? query.categoryId.trim() : undefined;
  const tagId = typeof query.tagId === "string" && query.tagId.trim() ? query.tagId.trim() : undefined;
  const onlyAvailable = query.onlyAvailable === "true" || query.onlyAvailable === true;

  const where: Prisma.MenuItemWhereInput = {
    ...(tenantId ? { tenantId } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(tagId ? { tags: { some: { tagId } } } : {}),
    ...(onlyAvailable
      ? {
          isAvailable: true,
          stock: { gt: 0 },
          tenant: { isActive: true, isOpen: true },
        }
      : {}),
    ...(search
      ? {
          OR: [{ name: { contains: search, mode: "insensitive" } }, { description: { contains: search, mode: "insensitive" } }],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.menuItem.count({ where }),
    prisma.menuItem.findMany({
      where,
      include: menuInclude,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
  ]);

  return {
    data: items.map(mapMenuItemDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getMenuById(id: string) {
  const item = await prisma.menuItem.findUnique({
    where: { id },
    include: menuInclude,
  });

  if (!item) {
    throw new AppError(404, "Menu tidak ditemukan", "MENU_NOT_FOUND");
  }

  return mapMenuItemDto(item);
}

export async function createMenuItem(tenantId: string, input: Record<string, unknown>) {
  const categoryId = typeof input.categoryId === "string" ? input.categoryId.trim() : "";
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() || null : null;
  const imageUrl = typeof input.imageUrl === "string" ? input.imageUrl.trim() || null : null;
  const price = parseNonNegativeInt(input.price);
  const stock = parseNonNegativeInt(input.stock);

  if (!categoryId || !name) {
    throw new AppError(400, "Nama menu dan kategori wajib diisi", "VALIDATION_ERROR");
  }
  if (price === null) {
    throw new AppError(400, "Harga menu harus berupa angka bulat minimal 0", "VALIDATION_ERROR");
  }
  if (stock === null) {
    throw new AppError(400, "Stok menu harus berupa angka bulat minimal 0", "VALIDATION_ERROR");
  }
  if (input.isAvailable !== undefined && typeof input.isAvailable !== "boolean") {
    throw new AppError(400, "Status ketersediaan menu harus berupa boolean", "VALIDATION_ERROR");
  }

  const isAvailable = input.isAvailable === undefined ? true : input.isAvailable;
  const tagIds = normalizeTagIds(input.tagIds);

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    throw new AppError(404, "Kategori tidak ditemukan", "CATEGORY_NOT_FOUND");
  }

  await assertTagsExist(tagIds);

  const created = await prisma.menuItem.create({
    data: {
      tenantId,
      categoryId,
      name,
      description,
      price,
      stock,
      isAvailable,
      imageUrl,
      ...(tagIds.length > 0
        ? {
            tags: {
              create: tagIds.map((tagId) => ({ tagId })),
            },
          }
        : {}),
    },
    include: menuInclude,
  });

  return mapMenuItemDto(created);
}

export async function updateMenuItem(menuId: string, tenantId: string, input: Record<string, unknown>) {
  const existing = await prisma.menuItem.findUnique({ where: { id: menuId } });
  if (!existing) {
    throw new AppError(404, "Menu tidak ditemukan", "MENU_NOT_FOUND");
  }
  if (existing.tenantId !== tenantId) {
    throw new AppError(403, "Anda tidak berhak mengubah menu milik stan lain", "FORBIDDEN");
  }

  const data: Prisma.MenuItemUpdateInput = {};

  if (input.categoryId !== undefined) {
    const categoryId = typeof input.categoryId === "string" ? input.categoryId.trim() : "";
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      throw new AppError(404, "Kategori tidak ditemukan", "CATEGORY_NOT_FOUND");
    }
    data.category = { connect: { id: categoryId } };
  }

  if (input.name !== undefined) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name) {
      throw new AppError(400, "Nama menu tidak boleh kosong", "VALIDATION_ERROR");
    }
    data.name = name;
  }

  if (input.description !== undefined) {
    data.description = input.description === null ? null : typeof input.description === "string" ? input.description.trim() || null : existing.description;
  }

  if (input.imageUrl !== undefined) {
    data.imageUrl = input.imageUrl === null ? null : typeof input.imageUrl === "string" ? input.imageUrl.trim() || null : existing.imageUrl;
  }

  if (input.price !== undefined) {
    const price = parseNonNegativeInt(input.price);
    if (price === null) {
      throw new AppError(400, "Harga menu harus berupa angka bulat minimal 0", "VALIDATION_ERROR");
    }
    data.price = price;
  }

  if (input.stock !== undefined) {
    const stock = parseNonNegativeInt(input.stock);
    if (stock === null) {
      throw new AppError(400, "Stok menu harus berupa angka bulat minimal 0", "VALIDATION_ERROR");
    }
    data.stock = stock;
  }

  if (input.isAvailable !== undefined) {
    if (typeof input.isAvailable !== "boolean") {
      throw new AppError(400, "Status ketersediaan menu harus berupa boolean", "VALIDATION_ERROR");
    }
    data.isAvailable = input.isAvailable;
  }

  const hasTagUpdate = input.tagIds !== undefined;
  const tagIds = hasTagUpdate ? normalizeTagIds(input.tagIds) : [];
  if (hasTagUpdate) {
    await assertTagsExist(tagIds);
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (hasTagUpdate) {
      await tx.menuItemTag.deleteMany({ where: { menuItemId: menuId } });
      if (tagIds.length > 0) {
        await tx.menuItemTag.createMany({
          data: tagIds.map((tagId) => ({ menuItemId: menuId, tagId })),
        });
      }
    }

    return tx.menuItem.update({
      where: { id: menuId },
      data,
      include: menuInclude,
    });
  });

  return mapMenuItemDto(updated);
}

export async function deleteMenuItem(menuId: string, tenantId: string) {
  const existing = await prisma.menuItem.findUnique({
    where: { id: menuId },
    include: {
      _count: { select: { orderItems: true } },
    },
  });

  if (!existing) {
    throw new AppError(404, "Menu tidak ditemukan", "MENU_NOT_FOUND");
  }
  if (existing.tenantId !== tenantId) {
    throw new AppError(403, "Anda tidak berhak menghapus menu milik stan lain", "FORBIDDEN");
  }

  // Jika sudah pernah dipesan (relasi OrderItem onDelete: Restrict), nonaktifkan agar riwayat transaksi tetap utuh
  if (existing._count.orderItems > 0) {
    const disabled = await prisma.menuItem.update({
      where: { id: menuId },
      data: { isAvailable: false, stock: 0 },
      include: menuInclude,
    });
    return {
      deleted: false,
      softDisabled: true,
      message: "Menu memiliki riwayat pesanan sehingga dinonaktifkan dari etalase",
      item: mapMenuItemDto(disabled),
    };
  }

  await prisma.menuItem.delete({ where: { id: menuId } });
  return {
    deleted: true,
    softDisabled: false,
    message: "Menu berhasil dihapus",
  };
}

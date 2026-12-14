import { Prisma, Role, Tenant } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/errorHandler";
import { buildPaginationMeta, parseListQuery } from "../../utils/pagination";

interface RatingSummary {
  averageRating: number | null;
  reviewCount: number;
}

type TenantRatingMap = Map<string, RatingSummary>;

async function getTenantRatingMap(tenantIds: string[]): Promise<TenantRatingMap> {
  const map: TenantRatingMap = new Map();
  if (tenantIds.length === 0) return map;

  const stats = await prisma.order.groupBy({
    by: ["tenantId"],
    where: {
      tenantId: { in: tenantIds },
      rating: { not: null },
    },
    _avg: { rating: true },
    _count: { rating: true },
  });

  for (const row of stats) {
    const avg = row._avg.rating;
    map.set(row.tenantId, {
      averageRating: avg !== null ? Math.round(avg * 10) / 10 : null,
      reviewCount: row._count.rating,
    });
  }

  return map;
}

function mapTenantDto(tenant: Tenant, rating?: RatingSummary) {
  return {
    id: tenant.id,
    ownerId: tenant.ownerId,
    name: tenant.name,
    boothCode: tenant.boothCode,
    description: tenant.description,
    imageUrl: tenant.imageUrl,
    isActive: tenant.isActive,
    isOpen: tenant.isOpen,
    averageRating: rating?.averageRating ?? null,
    reviewCount: rating?.reviewCount ?? 0,
    createdAt: tenant.createdAt.toISOString(),
    updatedAt: tenant.updatedAt.toISOString(),
  };
}

function parseOptionalBoolean(val: unknown): boolean | undefined {
  if (val === "true" || val === true) return true;
  if (val === "false" || val === false) return false;
  return undefined;
}

export async function listTenants(query: Record<string, unknown>) {
  const { search, sortBy, sortOrder, page, limit, skip } = parseListQuery(query, {
    allowedSortFields: ["name", "boothCode", "createdAt"] as const,
    defaultSortBy: "boothCode",
    defaultSortOrder: "asc",
  });

  const isActive = parseOptionalBoolean(query.isActive);
  const isOpen = parseOptionalBoolean(query.isOpen);

  const where: Prisma.TenantWhereInput = {
    ...(isActive !== undefined ? { isActive } : {}),
    ...(isOpen !== undefined ? { isOpen } : {}),
    ...(search
      ? {
          OR: [{ name: { contains: search, mode: "insensitive" } }, { boothCode: { contains: search, mode: "insensitive" } }],
        }
      : {}),
  };

  const [total, tenants] = await Promise.all([
    prisma.tenant.count({ where }),
    prisma.tenant.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
  ]);

  const ratingMap = await getTenantRatingMap(tenants.map((t) => t.id));

  return {
    data: tenants.map((t) => mapTenantDto(t, ratingMap.get(t.id))),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getTenantById(id: string) {
  const tenant = await prisma.tenant.findUnique({ where: { id } });
  if (!tenant) {
    throw new AppError(404, "Stan tidak ditemukan", "TENANT_NOT_FOUND");
  }

  const ratingMap = await getTenantRatingMap([tenant.id]);
  return mapTenantDto(tenant, ratingMap.get(tenant.id));
}

export async function createTenantByAdmin(input: { ownerId?: unknown; name?: unknown; boothCode?: unknown; description?: unknown; imageUrl?: unknown }) {
  const ownerId = typeof input.ownerId === "string" ? input.ownerId.trim() : "";
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const boothCode = typeof input.boothCode === "string" ? input.boothCode.trim().toUpperCase() : "";
  const description = typeof input.description === "string" ? input.description.trim() || null : null;
  const imageUrl = typeof input.imageUrl === "string" ? input.imageUrl.trim() || null : null;

  if (!ownerId || !name || !boothCode) {
    throw new AppError(400, "Pemilik stan, nama stan, dan kode booth wajib diisi", "VALIDATION_ERROR");
  }

  const [owner, existingOwnerTenant, existingBooth] = await Promise.all([prisma.user.findUnique({ where: { id: ownerId } }), prisma.tenant.findUnique({ where: { ownerId } }), prisma.tenant.findUnique({ where: { boothCode } })]);

  if (!owner) {
    throw new AppError(404, "Akun pemilik stan tidak ditemukan", "USER_NOT_FOUND");
  }
  if (!owner.isActive) {
    throw new AppError(400, "Akun pemilik stan sedang dinonaktifkan", "USER_INACTIVE");
  }
  if (owner.role === Role.ADMIN) {
    throw new AppError(400, "Akun admin tidak dapat ditetapkan sebagai pemilik stan", "INVALID_OWNER_ROLE");
  }
  if (existingOwnerTenant) {
    throw new AppError(409, "Pengguna ini sudah memiliki stan terdaftar", "OWNER_ALREADY_ASSIGNED");
  }
  if (existingBooth) {
    throw new AppError(409, `Kode booth ${boothCode} sudah digunakan`, "DUPLICATE_BOOTH_CODE");
  }

  const created = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        ownerId,
        name,
        boothCode,
        description,
        imageUrl,
      },
    });

    if (owner.role === Role.CUSTOMER) {
      await tx.user.update({
        where: { id: ownerId },
        data: { role: Role.TENANT },
      });
    }

    return tenant;
  });

  return mapTenantDto(created);
}

export async function updateTenant(tenantId: string, input: Record<string, unknown>, allowAdminFields: boolean) {
  const existing = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!existing) {
    throw new AppError(404, "Stan tidak ditemukan", "TENANT_NOT_FOUND");
  }

  const data: Prisma.TenantUpdateInput = {};

  if (input.name !== undefined) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name) {
      throw new AppError(400, "Nama stan tidak boleh kosong", "VALIDATION_ERROR");
    }
    data.name = name;
  }

  if (input.description !== undefined) {
    data.description = input.description === null ? null : typeof input.description === "string" ? input.description.trim() || null : existing.description;
  }

  if (input.imageUrl !== undefined) {
    data.imageUrl = input.imageUrl === null ? null : typeof input.imageUrl === "string" ? input.imageUrl.trim() || null : existing.imageUrl;
  }

  let nextIsActive = existing.isActive;

  if (allowAdminFields && input.isActive !== undefined) {
    if (typeof input.isActive !== "boolean") {
      throw new AppError(400, "Status aktif stan harus berupa boolean", "VALIDATION_ERROR");
    }
    nextIsActive = input.isActive;
    data.isActive = input.isActive;
    if (input.isActive === false) {
      data.isOpen = false;
    }
  }

  if (input.isOpen !== undefined) {
    if (typeof input.isOpen !== "boolean") {
      throw new AppError(400, "Status buka stan harus berupa boolean", "VALIDATION_ERROR");
    }
    if (input.isOpen === true && !nextIsActive) {
      throw new AppError(409, "Stan sedang dinonaktifkan oleh admin dan tidak dapat dibuka", "TENANT_INACTIVE");
    }
    data.isOpen = input.isOpen;
  }

  if (allowAdminFields && input.boothCode !== undefined) {
    const boothCode = typeof input.boothCode === "string" ? input.boothCode.trim().toUpperCase() : "";
    if (!boothCode) {
      throw new AppError(400, "Kode booth tidak boleh kosong", "VALIDATION_ERROR");
    }
    if (boothCode !== existing.boothCode) {
      const dup = await prisma.tenant.findUnique({ where: { boothCode } });
      if (dup) {
        throw new AppError(409, `Kode booth ${boothCode} sudah digunakan`, "DUPLICATE_BOOTH_CODE");
      }
    }
    data.boothCode = boothCode;
  }

  const updated = await prisma.tenant.update({
    where: { id: tenantId },
    data,
  });

  const ratingMap = await getTenantRatingMap([updated.id]);
  return mapTenantDto(updated, ratingMap.get(updated.id));
}

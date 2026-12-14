import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/errorHandler";
import { buildPaginationMeta, parseListQuery } from "../../utils/pagination";

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  tenant: {
    select: {
      id: true,
      name: true,
      boothCode: true,
    },
  },
} satisfies Prisma.UserSelect;

type SelectedUser = Prisma.UserGetPayload<{ select: typeof userSelect }>;

function mapUserDto(user: SelectedUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    tenant: user.tenant,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export async function listUsers(query: Record<string, unknown>) {
  const { search, sortBy, sortOrder, page, limit, skip } = parseListQuery(query, {
    allowedSortFields: ["createdAt", "name", "email"] as const,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
  });

  const rawRole = typeof query.role === "string" ? query.role.toUpperCase() : undefined;
  const role = rawRole && Object.values(Role).includes(rawRole as Role) ? (rawRole as Role) : undefined;

  const isActive = query.isActive === "true" ? true : query.isActive === "false" ? false : undefined;

  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [{ name: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit,
    }),
  ]);

  return {
    data: users.map(mapUserDto),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user) {
    throw new AppError(404, "Pengguna tidak ditemukan", "USER_NOT_FOUND");
  }

  return mapUserDto(user);
}

export async function updateUserByAdmin(targetUserId: string, currentAdminId: string, input: Record<string, unknown>) {
  const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!existing) {
    throw new AppError(404, "Pengguna tidak ditemukan", "USER_NOT_FOUND");
  }

  const data: Prisma.UserUpdateInput = {};

  if (input.name !== undefined) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name) {
      throw new AppError(400, "Nama pengguna tidak boleh kosong", "VALIDATION_ERROR");
    }
    data.name = name;
  }

  if (input.role !== undefined) {
    const role = typeof input.role === "string" ? (input.role.toUpperCase() as Role) : undefined;
    if (!role || !Object.values(Role).includes(role)) {
      throw new AppError(400, "Role pengguna tidak valid", "VALIDATION_ERROR");
    }
    if (targetUserId === currentAdminId && role !== Role.ADMIN) {
      throw new AppError(400, "Anda tidak dapat menurunkan role akun Anda sendiri", "SELF_ROLE_CHANGE");
    }
    data.role = role;
  }

  if (input.isActive !== undefined) {
    if (typeof input.isActive !== "boolean") {
      throw new AppError(400, "Status aktif harus berupa boolean", "VALIDATION_ERROR");
    }
    if (targetUserId === currentAdminId && input.isActive === false) {
      throw new AppError(400, "Anda tidak dapat menonaktifkan akun Anda sendiri", "SELF_DEACTIVATION");
    }
    data.isActive = input.isActive;
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data,
    select: userSelect,
  });

  return mapUserDto(updated);
}

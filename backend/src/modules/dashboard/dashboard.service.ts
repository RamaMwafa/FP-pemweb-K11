import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../middleware/errorHandler";

const ALL_ORDER_STATUSES: OrderStatus[] = [OrderStatus.WAITING_FOR_PAYMENT, OrderStatus.PENDING, OrderStatus.PREPARING, OrderStatus.READY_FOR_PICKUP, OrderStatus.ON_DELIVERY, OrderStatus.COMPLETED, OrderStatus.CANCELLED];

function buildOrderFilter(query: Record<string, unknown>, fixedTenantId?: string): Prisma.OrderWhereInput {
  const rawStatus = typeof query.status === "string" ? query.status.toUpperCase() : undefined;
  const status = rawStatus && ALL_ORDER_STATUSES.includes(rawStatus as OrderStatus) ? (rawStatus as OrderStatus) : undefined;

  const tenantId = fixedTenantId ?? (typeof query.tenantId === "string" && query.tenantId.trim() ? query.tenantId.trim() : undefined);

  const startDate = typeof query.startDate === "string" ? new Date(query.startDate) : undefined;
  const endDate = typeof query.endDate === "string" ? new Date(query.endDate) : undefined;

  return {
    ...(tenantId ? { tenantId } : {}),
    ...(status ? { status } : {}),
    ...(startDate && !Number.isNaN(startDate.getTime()) ? { createdAt: { gte: startDate } } : {}),
    ...(endDate && !Number.isNaN(endDate.getTime())
      ? {
          createdAt: {
            ...(startDate && !Number.isNaN(startDate.getTime()) ? { gte: startDate } : {}),
            lte: endDate,
          },
        }
      : {}),
  };
}

async function computeOrderMetrics(orderWhere: Prisma.OrderWhereInput) {
  const [statusGroups, completedAgg, categories, orderItems] = await Promise.all([
    prisma.order.groupBy({
      by: ["status"],
      where: orderWhere,
      _count: { _all: true },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: {
        ...orderWhere,
        status: OrderStatus.COMPLETED,
      },
      _sum: { totalAmount: true },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          ...orderWhere,
          ...(orderWhere.status ? {} : { status: { not: OrderStatus.CANCELLED } }),
        },
      },
      select: {
        quantity: true,
        unitPrice: true,
        menuItem: {
          select: {
            categoryId: true,
          },
        },
      },
    }),
  ]);

  const statusMap = new Map(
    statusGroups.map((g) => [
      g.status,
      {
        count: g._count._all,
        totalRevenue: g._sum.totalAmount ?? 0,
      },
    ]),
  );

  const byStatus = ALL_ORDER_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status)?.count ?? 0,
    totalRevenue: statusMap.get(status)?.totalRevenue ?? 0,
  }));

  const totalOrders = byStatus.reduce((acc, s) => acc + s.count, 0);
  const completedRevenue = completedAgg._sum.totalAmount ?? 0;

  const categoryAgg = new Map<string, { itemsSold: number; totalRevenue: number }>();
  for (const item of orderItems) {
    const catId = item.menuItem.categoryId;
    const prev = categoryAgg.get(catId) ?? { itemsSold: 0, totalRevenue: 0 };
    categoryAgg.set(catId, {
      itemsSold: prev.itemsSold + item.quantity,
      totalRevenue: prev.totalRevenue + item.unitPrice * item.quantity,
    });
  }

  const byCategory = categories.map((cat) => ({
    categoryId: cat.id,
    categoryName: cat.name,
    itemsSold: categoryAgg.get(cat.id)?.itemsSold ?? 0,
    totalRevenue: categoryAgg.get(cat.id)?.totalRevenue ?? 0,
  }));

  return {
    totalOrders,
    completedRevenue,
    byStatus,
    byCategory,
  };
}

export async function getTenantDashboard(tenantId: string, query: Record<string, unknown>) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      boothCode: true,
      isActive: true,
      isOpen: true,
    },
  });

  if (!tenant) {
    throw new AppError(404, "Stan tidak ditemukan", "TENANT_NOT_FOUND");
  }

  const orderWhere = buildOrderFilter(query, tenantId);

  const [metrics, ratingAgg] = await Promise.all([
    computeOrderMetrics(orderWhere),
    prisma.order.aggregate({
      where: { tenantId, rating: { not: null } },
      _avg: { rating: true },
    }),
  ]);

  const rawAvg = ratingAgg._avg.rating;

  return {
    tenant,
    totalOrders: metrics.totalOrders,
    completedRevenue: metrics.completedRevenue,
    averageRating: rawAvg !== null ? Math.round(rawAvg * 10) / 10 : null,
    byStatus: metrics.byStatus,
    byCategory: metrics.byCategory,
    generatedAt: new Date().toISOString(),
  };
}

export async function getAdminDashboard(query: Record<string, unknown>) {
  const orderWhere = buildOrderFilter(query);

  const [metrics, totalTenants, openTenants, tenants, allTenantOrders, completedTenantOrders] = await Promise.all([
    computeOrderMetrics(orderWhere),
    prisma.tenant.count(),
    prisma.tenant.count({ where: { isActive: true, isOpen: true } }),
    prisma.tenant.findMany({
      orderBy: { boothCode: "asc" },
      select: { id: true, name: true, boothCode: true },
    }),
    prisma.order.groupBy({
      by: ["tenantId"],
      where: orderWhere,
      _count: { _all: true },
    }),
    prisma.order.groupBy({
      by: ["tenantId"],
      where: {
        ...orderWhere,
        status: OrderStatus.COMPLETED,
      },
      _sum: { totalAmount: true },
    }),
  ]);

  const countMap = new Map(allTenantOrders.map((row) => [row.tenantId, row._count._all]));
  const revenueMap = new Map(completedTenantOrders.map((row) => [row.tenantId, row._sum.totalAmount ?? 0]));

  const byTenant = tenants.map((t) => ({
    tenantId: t.id,
    tenantName: t.name,
    boothCode: t.boothCode,
    orderCount: countMap.get(t.id) ?? 0,
    completedRevenue: revenueMap.get(t.id) ?? 0,
  }));

  return {
    totalOrders: metrics.totalOrders,
    totalTenants,
    openTenants,
    completedRevenue: metrics.completedRevenue,
    byStatus: metrics.byStatus,
    byCategory: metrics.byCategory,
    byTenant,
    generatedAt: new Date().toISOString(),
  };
}

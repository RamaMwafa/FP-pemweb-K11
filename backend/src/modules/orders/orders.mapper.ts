import type { Prisma } from '@prisma/client';

export const orderBaseInclude = {
  customer: {
    select: {
      id: true,
      name: true,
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
  items: {
    select: {
      id: true,
      menuItemId: true,
      menuItemName: true,
      unitPrice: true,
      quantity: true,
      notes: true,
    },
  },
} satisfies Prisma.OrderInclude;

export const orderDetailInclude = {
  ...orderBaseInclude,
  logs: {
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      actorId: true,
      fromStatus: true,
      toStatus: true,
      action: true,
      note: true,
      createdAt: true,
      actor: {
        select: {
          name: true,
        },
      },
    },
  },
} satisfies Prisma.OrderInclude;

export type OrderWithBase = Prisma.OrderGetPayload<{
  include: typeof orderBaseInclude;
}>;

export type OrderWithDetail = Prisma.OrderGetPayload<{
  include: typeof orderDetailInclude;
}>;

export function toOrderDto(order: OrderWithBase | OrderWithDetail) {
  const logs =
    'logs' in order && Array.isArray(order.logs)
      ? order.logs.map((log) => ({
          id: log.id,
          actorId: log.actorId,
          actorName: log.actor?.name ?? null,
          fromStatus: log.fromStatus,
          toStatus: log.toStatus,
          action: log.action,
          note: log.note,
          createdAt: log.createdAt.toISOString(),
        }))
      : undefined;

  return {
    id: order.id,
    orderCode: order.orderCode,
    checkoutGroupId: order.checkoutGroupId,
    customerId: order.customerId,
    customerName: order.customer.name,
    tenantId: order.tenantId,
    tenant: {
      id: order.tenant.id,
      name: order.tenant.name,
      boothCode: order.tenant.boothCode,
      isActive: order.tenant.isActive,
      isOpen: order.tenant.isOpen,
    },
    status: order.status,
    fulfillmentMethod: order.fulfillmentMethod,
    deliveryLocation: order.deliveryLocation,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentExpiresAt: order.paymentExpiresAt ? order.paymentExpiresAt.toISOString() : null,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    totalAmount: order.totalAmount,
    notes: order.notes,
    cancelReason: order.cancelReason,
    rating: order.rating,
    reviewComment: order.reviewComment,
    items: order.items,
    ...(logs !== undefined ? { logs } : {}),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

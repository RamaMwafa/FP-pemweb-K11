import crypto from 'crypto';
import {
  FulfillmentMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  Role,
} from '@prisma/client';
import { prisma } from '../../lib/prisma';
import type { AuthenticatedUser } from '../../middleware/auth';
import { AppError } from '../../middleware/errorHandler';
import { buildPaginationMeta, parseListQuery } from '../../utils/pagination';
import {
  orderBaseInclude,
  orderDetailInclude,
  type OrderWithBase,
  type OrderWithDetail,
  toOrderDto,
} from './orders.mapper';

const QRIS_EXPIRY_MS = 15 * 60 * 1000;
const TX_OPTIONS = { timeout: 15000 } as const;
const ORDER_SORT_FIELDS = ['createdAt', 'totalAmount', 'status'] as const;

export interface CheckoutItemInput {
  menuItemId: string;
  quantity: number;
  notes?: string;
}

export interface CheckoutInput {
  items: CheckoutItemInput[];
  fulfillmentMethod: FulfillmentMethod;
  deliveryLocation?: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${y}${m}${d}-${suffix}`;
}

async function expireOrdersIfNeeded(
  orders: Array<{ id: string; status: OrderStatus; paymentExpiresAt: Date | null }>
): Promise<boolean> {
  const now = new Date();
  const expiredIds = orders
    .filter(
      (order) =>
        order.status === OrderStatus.WAITING_FOR_PAYMENT &&
        order.paymentExpiresAt !== null &&
        order.paymentExpiresAt < now
    )
    .map((order) => order.id);

  if (expiredIds.length === 0) {
    return false;
  }

  await prisma.$transaction(async (tx) => {
    for (const id of expiredIds) {
      const updated = await tx.order.updateMany({
        where: {
          id,
          status: OrderStatus.WAITING_FOR_PAYMENT,
          paymentStatus: PaymentStatus.UNPAID,
        },
        data: {
          status: OrderStatus.CANCELLED,
          cancelReason: 'Batas waktu pembayaran QRIS telah berakhir',
        },
      });

      if (updated.count === 1) {
        await tx.orderLog.create({
          data: {
            orderId: id,
            actorId: null,
            fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
            toStatus: OrderStatus.CANCELLED,
            action: 'PAYMENT_EXPIRED',
            note: 'Pesanan dibatalkan otomatis karena melewati batas waktu pembayaran QRIS',
          },
        });
      }
    }
  }, TX_OPTIONS);

  return true;
}

function assertCustomerOrderOwner(orderCustomerId: string, userId: string): void {
  if (orderCustomerId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki akses ke pesanan ini', 'FORBIDDEN');
  }
}

function assertTenantOrderOwner(
  orderTenantId: string,
  user: AuthenticatedUser
): void {
  if (!user.tenantId || orderTenantId !== user.tenantId) {
    throw new AppError(403, 'Pesanan ini bukan milik stan Anda', 'FORBIDDEN');
  }
}

export async function checkoutOrders(customerId: string, input: CheckoutInput) {
  // Merge duplicate menuItemIds while preserving latest non-empty item note.
  const mergedItems = new Map<string, { quantity: number; notes: string | null }>();
  for (const item of input.items) {
    const existing = mergedItems.get(item.menuItemId);
    const cleanNote = item.notes?.trim() || null;
    if (existing) {
      existing.quantity += item.quantity;
      if (cleanNote !== null) {
        existing.notes = cleanNote;
      }
    } else {
      mergedItems.set(item.menuItemId, {
        quantity: item.quantity,
        notes: cleanNote,
      });
    }
  }

  const menuItemIds = Array.from(mergedItems.keys());
  const dbMenuItems = await prisma.menuItem.findMany({
    where: { id: { in: menuItemIds } },
    select: {
      id: true,
      tenantId: true,
      name: true,
      price: true,
      stock: true,
      isAvailable: true,
      tenant: {
        select: {
          id: true,
          name: true,
          boothCode: true,
          isActive: true,
          isOpen: true,
        },
      },
    },
  });

  const menuMap = new Map(dbMenuItems.map((m) => [m.id, m]));
  const missingIds = menuItemIds.filter((id) => !menuMap.has(id));
  if (missingIds.length > 0) {
    throw new AppError(404, 'Menu tidak ditemukan', 'MENU_NOT_FOUND', {
      missingIds,
    });
  }

  const deliveryLocation = input.deliveryLocation?.trim() || null;
  if (input.fulfillmentMethod === FulfillmentMethod.DELIVERY && !deliveryLocation) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', {
      deliveryLocation: ['Lokasi pengantaran wajib diisi untuk metode Diantar'],
    });
  }

  // Validate stall open/active gate and stock availability per item.
  const tenantGroups = new Map<
    string,
    Array<{
      menuItemId: string;
      menuItemName: string;
      unitPrice: number;
      quantity: number;
      notes: string | null;
    }>
  >();

  for (const [menuItemId, requested] of mergedItems.entries()) {
    const menu = menuMap.get(menuItemId)!;

    if (!menu.tenant.isActive || !menu.tenant.isOpen) {
      throw new AppError(
        409,
        `Stan ${menu.tenant.name} sedang tutup atau tidak aktif`,
        'STALL_CLOSED',
        { tenantId: menu.tenant.id, tenantName: menu.tenant.name }
      );
    }

    if (!menu.isAvailable || menu.stock < requested.quantity) {
      throw new AppError(
        422,
        `Stok tidak mencukupi untuk ${menu.name}`,
        'INSUFFICIENT_STOCK',
        {
          menuItemId: menu.id,
          menuItemName: menu.name,
          required: requested.quantity,
          available: menu.isAvailable ? menu.stock : 0,
        }
      );
    }

    const group = tenantGroups.get(menu.tenantId) ?? [];
    group.push({
      menuItemId: menu.id,
      menuItemName: menu.name,
      unitPrice: menu.price,
      quantity: requested.quantity,
      notes: requested.notes,
    });
    tenantGroups.set(menu.tenantId, group);
  }

  if (
    input.paymentMethod === PaymentMethod.CASH &&
    (tenantGroups.size > 1 || input.fulfillmentMethod !== FulfillmentMethod.SELF_PICKUP)
  ) {
    throw new AppError(
      400,
      'Pembayaran tunai hanya tersedia untuk pesanan 1 stan dengan metode Self Pick-up',
      'INVALID_PAYMENT_METHOD'
    );
  }

  const checkoutGroupId =
    input.paymentMethod === PaymentMethod.QRIS ? crypto.randomUUID() : null;
  const paymentExpiresAt =
    input.paymentMethod === PaymentMethod.QRIS
      ? new Date(Date.now() + QRIS_EXPIRY_MS)
      : null;
  const orderNotes = input.notes?.trim() || null;

  const createdOrders = await prisma.$transaction(async (tx) => {
    const results: OrderWithDetail[] = [];

    for (const [tenantId, items] of tenantGroups.entries()) {
      const totalAmount = items.reduce(
        (sum, entry) => sum + entry.unitPrice * entry.quantity,
        0
      );

      const created = await tx.order.create({
        data: {
          orderCode: generateOrderCode(),
          checkoutGroupId,
          customerId,
          tenantId,
          status: OrderStatus.WAITING_FOR_PAYMENT,
          fulfillmentMethod: input.fulfillmentMethod,
          deliveryLocation,
          paymentMethod: input.paymentMethod,
          paymentStatus: PaymentStatus.UNPAID,
          paymentExpiresAt,
          paidAt: null,
          totalAmount,
          notes: orderNotes,
          items: {
            create: items,
          },
          logs: {
            create: {
              actorId: customerId,
              fromStatus: null,
              toStatus: OrderStatus.WAITING_FOR_PAYMENT,
              action: 'CHECKOUT_CREATED',
              note:
                input.paymentMethod === PaymentMethod.QRIS
                  ? 'Checkout dibuat dengan simulasi pembayaran QRIS'
                  : 'Checkout dibuat dengan pembayaran tunai Self Pick-up',
            },
          },
        },
        include: orderDetailInclude,
      });

      results.push(created);
    }

    return results;
  }, TX_OPTIONS);

  return {
    checkoutGroupId,
    orders: createdOrders.map(toOrderDto),
  };
}

async function processQrisPayment(orders: OrderWithDetail[], customerId: string) {
  if (orders.length === 0) {
    throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
  }

  for (const order of orders) {
    assertCustomerOrderOwner(order.customerId, customerId);
    if (order.paymentMethod !== PaymentMethod.QRIS) {
      throw new AppError(
        400,
        'Pesanan ini tidak menggunakan metode pembayaran QRIS',
        'INVALID_PAYMENT_METHOD'
      );
    }
  }

  if (
    orders.some(
      (order) =>
        order.paymentStatus === PaymentStatus.PAID ||
        order.status !== OrderStatus.WAITING_FOR_PAYMENT
    )
  ) {
    throw new AppError(
      409,
      'Pesanan sudah dibayar atau sudah diproses',
      'ALREADY_PAID_OR_PROCESSED'
    );
  }

  const didExpire = await expireOrdersIfNeeded(orders);
  if (didExpire) {
    throw new AppError(
      409,
      'Batas waktu pembayaran QRIS telah berakhir',
      'PAYMENT_EXPIRED'
    );
  }

  const orderIds = orders.map((order) => order.id);
  const now = new Date();

  const updatedOrders = await prisma.$transaction(async (tx) => {
    const updateRes = await tx.order.updateMany({
      where: {
        id: { in: orderIds },
        status: OrderStatus.WAITING_FOR_PAYMENT,
        paymentStatus: PaymentStatus.UNPAID,
      },
      data: {
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PAID,
        paidAt: now,
      },
    });

    if (updateRes.count !== orderIds.length) {
      throw new AppError(
        409,
        'Pesanan sudah dibayar atau sudah diproses',
        'ALREADY_PAID_OR_PROCESSED'
      );
    }

    await tx.orderLog.createMany({
      data: orderIds.map((id) => ({
        orderId: id,
        actorId: customerId,
        fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
        toStatus: OrderStatus.PENDING,
        action: 'PAYMENT_CONFIRMED',
        note: 'Simulasi pembayaran QRIS berhasil',
      })),
    });

    return tx.order.findMany({
      where: { id: { in: orderIds } },
      include: orderDetailInclude,
      orderBy: { createdAt: 'asc' },
    });
  }, TX_OPTIONS);

  return updatedOrders.map(toOrderDto);
}

export async function payOrderQris(orderId: string, customerId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderDetailInclude,
  });

  if (!order) {
    throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
  }

  const [updated] = await processQrisPayment([order], customerId);
  return { order: updated };
}

export async function payCheckoutGroupQris(
  checkoutGroupId: string,
  customerId: string
) {
  const orders = await prisma.order.findMany({
    where: { checkoutGroupId },
    include: orderDetailInclude,
    orderBy: { createdAt: 'asc' },
  });

  const updatedOrders = await processQrisPayment(orders, customerId);
  return {
    checkoutGroupId,
    orders: updatedOrders,
  };
}

export async function confirmCashPayment(
  orderId: string,
  tenantUser: AuthenticatedUser
) {
  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        tenantId: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
    }

    assertTenantOrderOwner(order.tenantId, tenantUser);

    if (order.paymentMethod !== PaymentMethod.CASH) {
      throw new AppError(
        400,
        'Konfirmasi tunai hanya berlaku untuk pesanan metode CASH',
        'INVALID_PAYMENT_METHOD'
      );
    }

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.WAITING_FOR_PAYMENT,
        paymentStatus: PaymentStatus.UNPAID,
      },
      data: {
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PAID,
        paidAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        409,
        'Status pesanan tidak valid untuk konfirmasi pembayaran tunai',
        'INVALID_STATUS_TRANSITION'
      );
    }

    await tx.orderLog.create({
      data: {
        orderId,
        actorId: tenantUser.id,
        fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
        toStatus: OrderStatus.PENDING,
        action: 'CASH_CONFIRMED',
        note: 'Pembayaran tunai dikonfirmasi oleh kasir stan',
      },
    });

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  }, TX_OPTIONS);

  return { order: toOrderDto(updatedOrder) };
}

/**
 * Atomically transitions a PENDING order to PREPARING, verifies and deducts
 * MenuItem stock for every OrderItem, and writes an OrderLog entry.
 * Rolls back all changes if any item has insufficient stock.
 */
export async function acceptOrder(
  orderId: string,
  tenantUser: AuthenticatedUser
) {
  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          select: {
            menuItemId: true,
            menuItemName: true,
            quantity: true,
          },
        },
      },
    });

    if (!order) {
      throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
    }

    assertTenantOrderOwner(order.tenantId, tenantUser);

    const statusUpdate = await tx.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.PENDING,
      },
      data: {
        status: OrderStatus.PREPARING,
      },
    });

    if (statusUpdate.count !== 1) {
      throw new AppError(
        409,
        'Pesanan hanya dapat diterima saat berstatus Pending',
        'INVALID_STATUS_TRANSITION',
        { currentStatus: order.status }
      );
    }

    const qtyByMenuId = new Map<string, { quantity: number; fallbackName: string }>();
    for (const item of order.items) {
      const existing = qtyByMenuId.get(item.menuItemId);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        qtyByMenuId.set(item.menuItemId, {
          quantity: item.quantity,
          fallbackName: item.menuItemName,
        });
      }
    }

    for (const [menuItemId, reqQty] of qtyByMenuId.entries()) {
      const decremented = await tx.menuItem.updateMany({
        where: {
          id: menuItemId,
          tenantId: order.tenantId,
          isAvailable: true,
          stock: { gte: reqQty.quantity },
        },
        data: {
          stock: { decrement: reqQty.quantity },
        },
      });

      if (decremented.count !== 1) {
        const currentMenu = await tx.menuItem.findUnique({
          where: { id: menuItemId },
          select: { name: true, stock: true, isAvailable: true },
        });
        const itemName = currentMenu?.name ?? reqQty.fallbackName;
        const available =
          currentMenu && currentMenu.isAvailable ? currentMenu.stock : 0;

        throw new AppError(
          422,
          `Stok tidak mencukupi untuk ${itemName}`,
          'INSUFFICIENT_STOCK',
          {
            menuItemId,
            menuItemName: itemName,
            required: reqQty.quantity,
            available,
          }
        );
      }
    }

    await tx.orderLog.create({
      data: {
        orderId,
        actorId: tenantUser.id,
        fromStatus: OrderStatus.PENDING,
        toStatus: OrderStatus.PREPARING,
        action: 'TENANT_ACCEPTED',
        note: 'Pesanan diterima dan stok menu dikurangi',
      },
    });

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  }, TX_OPTIONS);

  return { order: toOrderDto(updatedOrder) };
}

export async function rejectOrder(
  orderId: string,
  tenantUser: AuthenticatedUser,
  reason: string
) {
  const cleanReason = reason.trim();

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        tenantId: true,
        status: true,
        paymentStatus: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
    }

    assertTenantOrderOwner(order.tenantId, tenantUser);

    const nextPaymentStatus =
      order.paymentStatus === PaymentStatus.PAID
        ? PaymentStatus.REFUNDED
        : order.paymentStatus;

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.PENDING,
      },
      data: {
        status: OrderStatus.CANCELLED,
        paymentStatus: nextPaymentStatus,
        cancelReason: cleanReason,
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        409,
        'Pesanan hanya dapat ditolak saat berstatus Pending',
        'INVALID_STATUS_TRANSITION',
        { currentStatus: order.status }
      );
    }

    await tx.orderLog.create({
      data: {
        orderId,
        actorId: tenantUser.id,
        fromStatus: OrderStatus.PENDING,
        toStatus: OrderStatus.CANCELLED,
        action: 'TENANT_REJECTED',
        note:
          nextPaymentStatus === PaymentStatus.REFUNDED
            ? `${cleanReason} (dana dikembalikan / REFUNDED)`
            : cleanReason,
      },
    });

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  }, TX_OPTIONS);

  return { order: toOrderDto(updatedOrder) };
}

export async function advanceOrderStatus(
  orderId: string,
  tenantUser: AuthenticatedUser,
  targetStatus: OrderStatus
) {
  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        tenantId: true,
        status: true,
        fulfillmentMethod: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
    }

    assertTenantOrderOwner(order.tenantId, tenantUser);

    let action: string | null = null;
    let logNote = '';

    if (
      order.status === OrderStatus.PREPARING &&
      targetStatus === OrderStatus.READY_FOR_PICKUP &&
      order.fulfillmentMethod === FulfillmentMethod.SELF_PICKUP
    ) {
      action = 'READY_FOR_PICKUP';
      logNote = 'Pesanan selesai dimasak dan siap diambil di stan';
    } else if (
      order.status === OrderStatus.PREPARING &&
      targetStatus === OrderStatus.ON_DELIVERY &&
      order.fulfillmentMethod === FulfillmentMethod.DELIVERY
    ) {
      action = 'ON_DELIVERY';
      logNote = 'Pesanan selesai dimasak dan sedang diantar';
    } else if (
      (order.status === OrderStatus.READY_FOR_PICKUP ||
        order.status === OrderStatus.ON_DELIVERY) &&
      targetStatus === OrderStatus.COMPLETED
    ) {
      action = 'ORDER_COMPLETED';
      logNote = 'Pesanan telah diterima pelanggan dan selesai';
    }

    if (!action) {
      throw new AppError(
        409,
        `Transisi status dari ${order.status} ke ${targetStatus} tidak diizinkan`,
        'INVALID_STATUS_TRANSITION',
        {
          fromStatus: order.status,
          toStatus: targetStatus,
          fulfillmentMethod: order.fulfillmentMethod,
        }
      );
    }

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: order.status,
      },
      data: {
        status: targetStatus,
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        409,
        'Status pesanan telah berubah sebelum permintaan diproses',
        'INVALID_STATUS_TRANSITION'
      );
    }

    await tx.orderLog.create({
      data: {
        orderId,
        actorId: tenantUser.id,
        fromStatus: order.status,
        toStatus: targetStatus,
        action,
        note: logNote,
      },
    });

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  }, TX_OPTIONS);

  return { order: toOrderDto(updatedOrder) };
}

export async function cancelOrder(
  orderId: string,
  customerId: string,
  reason?: string
) {
  const cleanReason = reason?.trim() || 'Dibatalkan oleh pelanggan';

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        customerId: true,
        status: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
    }

    assertCustomerOrderOwner(order.customerId, customerId);

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: OrderStatus.WAITING_FOR_PAYMENT,
      },
      data: {
        status: OrderStatus.CANCELLED,
        cancelReason: cleanReason,
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        409,
        'Pesanan hanya dapat dibatalkan saat menunggu pembayaran',
        'INVALID_STATUS_TRANSITION',
        { currentStatus: order.status }
      );
    }

    await tx.orderLog.create({
      data: {
        orderId,
        actorId: customerId,
        fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
        toStatus: OrderStatus.CANCELLED,
        action: 'CUSTOMER_CANCELLED',
        note: cleanReason,
      },
    });

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  }, TX_OPTIONS);

  return { order: toOrderDto(updatedOrder) };
}

export async function rateOrder(
  orderId: string,
  customerId: string,
  rating: number,
  reviewComment?: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      customerId: true,
      status: true,
      rating: true,
    },
  });

  if (!order) {
    throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
  }

  assertCustomerOrderOwner(order.customerId, customerId);

  if (order.status !== OrderStatus.COMPLETED) {
    throw new AppError(
      409,
      'Rating hanya dapat diberikan pada pesanan yang sudah selesai',
      'ORDER_NOT_COMPLETED'
    );
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: orderId,
      status: OrderStatus.COMPLETED,
      rating: null,
    },
    data: {
      rating,
      reviewComment: reviewComment?.trim() || null,
    },
  });

  if (updated.count !== 1) {
    throw new AppError(
      409,
      'Pesanan ini sudah pernah diberi rating',
      'ALREADY_RATED'
    );
  }

  const refreshed = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: orderDetailInclude,
  });

  return { order: toOrderDto(refreshed) };
}

function asEnumFilter<T extends string>(
  value: unknown,
  validValues: readonly T[],
  fieldName: string
): T | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value === 'string' && (validValues as readonly string[]).includes(value)) {
    return value as T;
  }
  throw new AppError(400, 'Filter query tidak valid', 'VALIDATION_ERROR', {
    [fieldName]: [`Nilai ${fieldName} tidak valid`],
  });
}

export async function listOrders(
  user: AuthenticatedUser,
  query: Record<string, unknown>
) {
  const parsed = parseListQuery(query, {
    allowedSortFields: ORDER_SORT_FIELDS,
    defaultSortBy: 'createdAt',
    defaultSortOrder: 'desc',
  });

  const where: Prisma.OrderWhereInput = {};

  if (user.role === Role.CUSTOMER) {
    where.customerId = user.id;
  } else if (user.role === Role.TENANT) {
    if (!user.tenantId) {
      throw new AppError(
        403,
        'Akun tenant belum terhubung ke stan manapun',
        'TENANT_NOT_ASSIGNED'
      );
    }
    where.tenantId = user.tenantId;
  } else if (typeof query.tenantId === 'string' && query.tenantId.trim()) {
    where.tenantId = query.tenantId.trim();
  }

  const status = asEnumFilter(query.status, Object.values(OrderStatus), 'status');
  if (status) {
    where.status = status;
  }

  const fulfillmentMethod = asEnumFilter(
    query.fulfillmentMethod,
    Object.values(FulfillmentMethod),
    'fulfillmentMethod'
  );
  if (fulfillmentMethod) {
    where.fulfillmentMethod = fulfillmentMethod;
  }

  const paymentMethod = asEnumFilter(
    query.paymentMethod,
    Object.values(PaymentMethod),
    'paymentMethod'
  );
  if (paymentMethod) {
    where.paymentMethod = paymentMethod;
  }

  const paymentStatus = asEnumFilter(
    query.paymentStatus,
    Object.values(PaymentStatus),
    'paymentStatus'
  );
  if (paymentStatus) {
    where.paymentStatus = paymentStatus;
  }

  if (typeof query.checkoutGroupId === 'string' && query.checkoutGroupId.trim()) {
    where.checkoutGroupId = query.checkoutGroupId.trim();
  }

  if (parsed.search) {
    where.OR = [
      { orderCode: { contains: parsed.search, mode: 'insensitive' } },
      { customer: { name: { contains: parsed.search, mode: 'insensitive' } } },
      { tenant: { name: { contains: parsed.search, mode: 'insensitive' } } },
      {
        items: {
          some: {
            menuItemName: { contains: parsed.search, mode: 'insensitive' },
          },
        },
      },
    ];
  }

  const orderBy: Prisma.OrderOrderByWithRelationInput = {
    [parsed.sortBy]: parsed.sortOrder,
  };

  let [total, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: orderBaseInclude,
      orderBy,
      skip: parsed.skip,
      take: parsed.limit,
    }),
  ]);

  const didExpire = await expireOrdersIfNeeded(rows);
  if (didExpire) {
    [total, rows] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: orderBaseInclude,
        orderBy,
        skip: parsed.skip,
        take: parsed.limit,
      }),
    ]);
  }

  return {
    data: (rows as OrderWithBase[]).map(toOrderDto),
    meta: buildPaginationMeta(total, parsed.page, parsed.limit),
  };
}

export async function getOrderById(orderId: string, user: AuthenticatedUser) {
  let order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderDetailInclude,
  });

  if (!order) {
    throw new AppError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND');
  }

  if (user.role === Role.CUSTOMER) {
    assertCustomerOrderOwner(order.customerId, user.id);
  } else if (user.role === Role.TENANT) {
    assertTenantOrderOwner(order.tenantId, user);
  }

  const didExpire = await expireOrdersIfNeeded([order]);
  if (didExpire) {
    order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderDetailInclude,
    });
  }

  return { order: toOrderDto(order) };
}

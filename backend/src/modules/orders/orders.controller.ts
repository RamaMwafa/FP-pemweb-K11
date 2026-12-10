import {
  FulfillmentMethod,
  OrderStatus,
  PaymentMethod,
} from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../../middleware/errorHandler';
import {
  acceptOrder,
  advanceOrderStatus,
  cancelOrder,
  checkoutOrders,
  confirmCashPayment,
  getOrderById,
  listOrders,
  payCheckoutGroupQris,
  payOrderQris,
  rateOrder,
  rejectOrder,
  type CheckoutItemInput,
} from './orders.service';

function asRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR');
  }
  return body as Record<string, unknown>;
}

function getParam(value: string | string[] | undefined, name: string): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || raw.trim().length === 0) {
    throw new AppError(400, `Parameter ${name} wajib diisi`, 'VALIDATION_ERROR');
  }
  return raw.trim();
}

export const listOrdersHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const result = await listOrders(req.user, req.query as Record<string, unknown>);
  res.status(200).json(result);
};

export const getOrderByIdHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await getOrderById(orderId, req.user);
  res.status(200).json(result);
};

export const checkoutHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const body = asRecord(req.body);
  const details: Record<string, string[]> = {};

  const parsedItems: CheckoutItemInput[] = [];
  if (!Array.isArray(body.items) || body.items.length === 0) {
    details.items = ['Keranjang tidak boleh kosong'];
  } else {
    body.items.forEach((rawItem, idx) => {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
        details[`items.${idx}`] = ['Format item tidak valid'];
        return;
      }
      const entry = rawItem as Record<string, unknown>;
      const menuItemId =
        typeof entry.menuItemId === 'string' ? entry.menuItemId.trim() : '';
      const quantity =
        typeof entry.quantity === 'number' && Number.isInteger(entry.quantity)
          ? entry.quantity
          : 0;
      const notes = typeof entry.notes === 'string' ? entry.notes : undefined;

      if (!menuItemId) {
        details[`items.${idx}.menuItemId`] = ['menuItemId wajib diisi'];
      }
      if (quantity < 1 || quantity > 100) {
        details[`items.${idx}.quantity`] = ['Jumlah item harus bilangan bulat 1–100'];
      }
      if (menuItemId && quantity >= 1 && quantity <= 100) {
        parsedItems.push({ menuItemId, quantity, notes });
      }
    });
  }

  const fulfillmentMethod =
    typeof body.fulfillmentMethod === 'string' &&
    Object.values(FulfillmentMethod).includes(body.fulfillmentMethod as FulfillmentMethod)
      ? (body.fulfillmentMethod as FulfillmentMethod)
      : null;

  if (!fulfillmentMethod) {
    details.fulfillmentMethod = ['Metode pengambilan harus SELF_PICKUP atau DELIVERY'];
  }

  const paymentMethod =
    typeof body.paymentMethod === 'string' &&
    Object.values(PaymentMethod).includes(body.paymentMethod as PaymentMethod)
      ? (body.paymentMethod as PaymentMethod)
      : null;

  if (!paymentMethod) {
    details.paymentMethod = ['Metode pembayaran harus QRIS atau CASH'];
  }

  const deliveryLocation =
    typeof body.deliveryLocation === 'string' ? body.deliveryLocation : undefined;
  if (
    fulfillmentMethod === FulfillmentMethod.DELIVERY &&
    (!deliveryLocation || deliveryLocation.trim().length < 3)
  ) {
    details.deliveryLocation = ['Lokasi pengantaran wajib diisi (minimal 3 karakter)'];
  }

  const notes = typeof body.notes === 'string' ? body.notes : undefined;

  if (Object.keys(details).length > 0 || !fulfillmentMethod || !paymentMethod) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', details);
  }

  const result = await checkoutOrders(req.user.id, {
    items: parsedItems,
    fulfillmentMethod,
    deliveryLocation,
    paymentMethod,
    notes,
  });

  res.status(201).json(result);
};

export const payOrderQrisHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await payOrderQris(orderId, req.user.id);
  res.status(200).json(result);
};

export const payCheckoutGroupQrisHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const groupId = getParam(req.params.groupId, 'groupId');
  const result = await payCheckoutGroupQris(groupId, req.user.id);
  res.status(200).json(result);
};

export const confirmCashHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await confirmCashPayment(orderId, req.user);
  res.status(200).json(result);
};

export const acceptOrderHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await acceptOrder(orderId, req.user);
  res.status(200).json(result);
};

export const rejectOrderHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const body = asRecord(req.body);
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (reason.length < 3) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', {
      reason: ['Alasan penolakan wajib diisi (minimal 3 karakter)'],
    });
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await rejectOrder(orderId, req.user, reason);
  res.status(200).json(result);
};

export const advanceOrderStatusHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const body = asRecord(req.body);
  const rawStatus = body.status;
  if (
    typeof rawStatus !== 'string' ||
    !Object.values(OrderStatus).includes(rawStatus as OrderStatus)
  ) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', {
      status: ['Status tujuan tidak valid'],
    });
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await advanceOrderStatus(
    orderId,
    req.user,
    rawStatus as OrderStatus
  );
  res.status(200).json(result);
};

export const cancelOrderHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  let reason: string | undefined;
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    const rawReason = (req.body as Record<string, unknown>).reason;
    if (typeof rawReason === 'string') {
      reason = rawReason;
    }
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await cancelOrder(orderId, req.user.id, reason);
  res.status(200).json(result);
};

export const rateOrderHandler: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError(401, 'Token autentikasi diperlukan', 'UNAUTHORIZED');
  }

  const body = asRecord(req.body);
  const details: Record<string, string[]> = {};

  const rating =
    typeof body.rating === 'number' && Number.isInteger(body.rating)
      ? body.rating
      : 0;
  if (rating < 1 || rating > 5) {
    details.rating = ['Rating harus berupa angka bulat 1 sampai 5'];
  }

  const reviewComment =
    typeof body.reviewComment === 'string' ? body.reviewComment : undefined;

  if (Object.keys(details).length > 0) {
    throw new AppError(400, 'Data permintaan tidak valid', 'VALIDATION_ERROR', details);
  }

  const orderId = getParam(req.params.id, 'id');
  const result = await rateOrder(orderId, req.user.id, rating, reviewComment);
  res.status(200).json(result);
};

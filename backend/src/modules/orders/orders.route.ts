import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  requireAuth,
  requireRole,
  requireTenantOwner,
} from '../../middleware/auth';
import {
  acceptOrderHandler,
  advanceOrderStatusHandler,
  cancelOrderHandler,
  checkoutHandler,
  confirmCashHandler,
  getOrderByIdHandler,
  listOrdersHandler,
  payCheckoutGroupQrisHandler,
  payOrderQrisHandler,
  rateOrderHandler,
  rejectOrderHandler,
} from './orders.controller';

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

ordersRouter.get('/', listOrdersHandler);
ordersRouter.post('/checkout', requireRole(Role.CUSTOMER), checkoutHandler);
ordersRouter.post(
  '/checkout-group/:groupId/pay',
  requireRole(Role.CUSTOMER),
  payCheckoutGroupQrisHandler
);

ordersRouter.get('/:id', getOrderByIdHandler);
ordersRouter.post('/:id/pay', requireRole(Role.CUSTOMER), payOrderQrisHandler);
ordersRouter.post('/:id/confirm-cash', requireTenantOwner, confirmCashHandler);
ordersRouter.post('/:id/accept', requireTenantOwner, acceptOrderHandler);
ordersRouter.post('/:id/reject', requireTenantOwner, rejectOrderHandler);
ordersRouter.patch('/:id/status', requireTenantOwner, advanceOrderStatusHandler);
ordersRouter.post('/:id/cancel', requireRole(Role.CUSTOMER), cancelOrderHandler);
ordersRouter.post('/:id/rate', requireRole(Role.CUSTOMER), rateOrderHandler);

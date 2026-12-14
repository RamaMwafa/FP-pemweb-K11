import { Router } from 'express';
import { authRouter } from '../modules/auth/auth.route';
import categoriesRouter from '../modules/categories/categories.routes';
import dashboardRouter from '../modules/dashboard/dashboard.routes';
import menusRouter from '../modules/menus/menus.routes';
import { ordersRouter } from '../modules/orders/orders.route';
import tagsRouter from '../modules/tags/tags.routes';
import tenantsRouter from '../modules/tenants/tenants.routes';
import usersRouter from '../modules/users/users.routes';
import { healthRouter } from './health.route';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/orders', ordersRouter);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/tags', tagsRouter);
apiRouter.use('/tenants', tenantsRouter);
apiRouter.use('/menus', menusRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/dashboard', dashboardRouter);

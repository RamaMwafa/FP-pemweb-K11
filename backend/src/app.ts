import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFound";
import { apiRouter } from "./routes";
import categoriesRouter from "./modules/categories/categories.routes";
import tagsRouter from "./modules/tags/tags.routes";
import tenantsRouter from "./modules/tenants/tenants.routes";
import menusRouter from "./modules/menus/menus.routes";
import usersRouter from "./modules/users/users.routes";
import dashboardRouter from "./modules/dashboard/dashboard.routes";

export const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json());
app.use("/api/categories", categoriesRouter);
app.use("/api/tags", tagsRouter);
app.use("/api/tenants", tenantsRouter);
app.use("/api/menus", menusRouter);
app.use("/api/users", usersRouter);
app.use("/api/dashboard", dashboardRouter);

app.use("/api", apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRole, requireTenantOwner } from "../../middleware/auth";
import * as dashboardService from "./dashboard.service";

const router = Router();

// GET /api/dashboard/tenant — Metrik penuh untuk stan milik tenant yang login
router.get("/tenant", requireAuth, requireTenantOwner, async (req, res) => {
  const summary = await dashboardService.getTenantDashboard(req.user!.tenantId!, req.query as Record<string, unknown>);
  res.json(summary);
});

// GET /api/dashboard/admin — Metrik penuh seluruh Kantin Pusat untuk ADMIN
router.get("/admin", requireAuth, requireRole(Role.ADMIN), async (req, res) => {
  const summary = await dashboardService.getAdminDashboard(req.query as Record<string, unknown>);
  res.json(summary);
});

export default router;

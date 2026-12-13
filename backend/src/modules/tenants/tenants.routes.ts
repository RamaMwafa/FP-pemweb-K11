import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRole, requireTenantOwner } from "../../middleware/auth";
import { AppError } from "../../middleware/errorHandler";
import * as tenantService from "./tenants.service";

const router = Router();

// GET /api/tenants — Publik (daftar stan dengan search, filter, sort, pagination)
router.get("/", async (req, res) => {
  const result = await tenantService.listTenants(req.query as Record<string, unknown>);
  res.json(result);
});

// GET /api/tenants/me — Profil stan milik tenant yang sedang login
router.get("/me", requireAuth, requireTenantOwner, async (req, res) => {
  const tenant = await tenantService.getTenantById(req.user!.tenantId!);
  res.json(tenant);
});

// PATCH /api/tenants/me — Pemilik stan mengedit profil stannya sendiri
router.patch("/me", requireAuth, requireTenantOwner, async (req, res) => {
  const updated = await tenantService.updateTenant(req.user!.tenantId!, req.body ?? {}, false);
  res.json(updated);
});

// PATCH /api/tenants/me/status — Pemilik stan toggle Open / Closed
router.patch("/me/status", requireAuth, requireTenantOwner, async (req, res) => {
  if (typeof req.body?.isOpen !== "boolean") {
    throw new AppError(400, "Field isOpen wajib berupa boolean", "VALIDATION_ERROR");
  }
  const updated = await tenantService.updateTenant(req.user!.tenantId!, { isOpen: req.body.isOpen }, false);
  res.json(updated);
});

// GET /api/tenants/:id — Publik (detail stan)
router.get("/:id", async (req, res) => {
  const tenant = await tenantService.getTenantById(String(req.params.id));
  res.json(tenant);
});

// POST /api/tenants — Khusus ADMIN (tambah stan baru)
router.post("/", requireAuth, requireRole(Role.ADMIN), async (req, res) => {
  const created = await tenantService.createTenantByAdmin(req.body ?? {});
  res.status(201).json(created);
});

// PATCH /api/tenants/:id — Khusus ADMIN (edit stan & toggle isActive)
router.patch("/:id", requireAuth, requireRole(Role.ADMIN), async (req, res) => {
  const updated = await tenantService.updateTenant(String(req.params.id), req.body ?? {}, true);
  res.json(updated);
});

export default router;

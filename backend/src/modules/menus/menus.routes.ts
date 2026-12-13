import { Router } from "express";
import { requireAuth, requireTenantOwner } from "../../middleware/auth";
import * as menuService from "./menus.service";

const router = Router();

// GET /api/menus — Publik (endpoint daftar utama: search, filter, sort, pagination)
router.get("/", async (req, res) => {
  const result = await menuService.listMenus(req.query as Record<string, unknown>);
  res.json(result);
});

// GET /api/menus/:id — Publik (detail menu)
router.get("/:id", async (req, res) => {
  const menu = await menuService.getMenuById(String(req.params.id));
  res.json(menu);
});

// POST /api/menus — Khusus TENANT (tambah menu baru pada stan miliknya)
router.post("/", requireAuth, requireTenantOwner, async (req, res) => {
  const created = await menuService.createMenuItem(req.user!.tenantId!, req.body ?? {});
  res.status(201).json(created);
});

// PATCH /api/menus/:id — Khusus TENANT (edit menu, stok, ketersediaan, & tags)
router.patch("/:id", requireAuth, requireTenantOwner, async (req, res) => {
  const updated = await menuService.updateMenuItem(String(req.params.id), req.user!.tenantId!, req.body ?? {});
  res.json(updated);
});

// DELETE /api/menus/:id — Khusus TENANT (hapus atau nonaktifkan menu)
router.delete("/:id", requireAuth, requireTenantOwner, async (req, res) => {
  const result = await menuService.deleteMenuItem(String(req.params.id), req.user!.tenantId!);
  res.json(result);
});

export default router;

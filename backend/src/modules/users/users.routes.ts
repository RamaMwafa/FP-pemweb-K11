import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import * as userService from "./users.service";

const router = Router();

// Seluruh endpoint /api/users hanya dapat diakses oleh ADMIN
router.use(requireAuth, requireRole(Role.ADMIN));

// GET /api/users — Daftar akun pengguna (search, filter role/isActive, sort, pagination)
router.get("/", async (req, res) => {
  const result = await userService.listUsers(req.query as Record<string, unknown>);
  res.json(result);
});

// GET /api/users/:id — Detail pengguna
router.get("/:id", async (req, res) => {
  const user = await userService.getUserById(String(req.params.id));
  res.json(user);
});

// PATCH /api/users/:id — Ubah nama, role, atau status aktif pengguna
router.patch("/:id", async (req, res) => {
  const updated = await userService.updateUserByAdmin(String(req.params.id), req.user!.id, req.body ?? {});
  res.json(updated);
});

export default router;

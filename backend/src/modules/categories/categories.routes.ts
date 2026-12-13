import { Role } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { requireAuth, requireRole } from "../../middleware/auth";
import { AppError } from "../../middleware/errorHandler";

const router = Router();

function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

// GET /api/categories — Publik (untuk dropdown & filter menu)
router.get("/", async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  res.json(categories);
});

// POST /api/categories — Khusus ADMIN
router.post("/", requireAuth, requireRole(Role.ADMIN), async (req, res) => {
  const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!rawName) {
    throw new AppError(400, "Nama kategori wajib diisi", "VALIDATION_ERROR", {
      name: ["Nama kategori tidak boleh kosong"],
    });
  }

  const slug = toSlug(rawName);
  if (!slug) {
    throw new AppError(400, "Nama kategori tidak valid", "VALIDATION_ERROR");
  }

  const existing = await prisma.category.findFirst({
    where: {
      OR: [{ name: { equals: rawName, mode: "insensitive" } }, { slug }],
    },
  });

  if (existing) {
    throw new AppError(409, "Kategori sudah terdaftar", "DUPLICATE_CATEGORY");
  }

  const category = await prisma.category.create({
    data: { name: rawName, slug },
    select: { id: true, name: true, slug: true },
  });

  res.status(201).json(category);
});

export default router;

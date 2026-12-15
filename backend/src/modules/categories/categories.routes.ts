import { Router } from "express";
import { prisma } from "../../lib/prisma";

const router = Router();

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

export default router;

import { Router } from "express";
import { toProfileDto } from "../lib/dto";
import { asyncHandler } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { computeAnalytics, computeStats } from "../lib/shared";
import { loadDb } from "../lib/snapshot";
import { requireAuth, requireRole } from "../middleware/auth";

export const overviewRouter = Router();

/** Public headline numbers for the landing page. */
overviewRouter.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    res.json(computeStats(await loadDb()));
  }),
);

/** TPO: chart data for branch-wise placement, package bands and the application funnel. */
overviewRouter.get(
  "/analytics",
  requireAuth,
  requireRole("TPO"),
  asyncHandler(async (_req, res) => {
    res.json(computeAnalytics(await loadDb()));
  }),
);

/** TPO: the full student list. */
overviewRouter.get(
  "/students",
  requireAuth,
  requireRole("TPO"),
  asyncHandler(async (_req, res) => {
    const students = await prisma.studentProfile.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { rollNo: "asc" },
    });
    res.json(students.map(toProfileDto));
  }),
);

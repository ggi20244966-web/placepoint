import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { toApplicationDto, toCandidateDto, toDriveDto, toMyApplicationDto } from "../lib/dto";
import { asyncHandler, HttpError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { checkEligibility } from "../lib/shared";
import { authUserId, requireAuth, requireRole } from "../middleware/auth";

export const applicationsRouter = Router();

/** Student: my applications with their drives. */
applicationsRouter.get(
  "/mine",
  requireAuth,
  requireRole("STUDENT"),
  asyncHandler(async (req, res) => {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: authUserId(req) } });
    if (!profile) throw new HttpError(404, "Student profile not found");
    const apps = await prisma.application.findMany({
      where: { studentId: profile.id },
      include: { drive: true },
      orderBy: { updatedAt: "desc" },
    });
    res.json(apps.map(toMyApplicationDto));
  }),
);

const applyBody = z.object({ driveId: z.string().min(1, "Choose a drive") });

/** Student: apply to a drive. The eligibility engine runs here too, so the rule cannot be bypassed from the browser. */
applicationsRouter.post(
  "/",
  requireAuth,
  requireRole("STUDENT"),
  asyncHandler(async (req, res) => {
    const { driveId } = applyBody.parse(req.body);
    const profile = await prisma.studentProfile.findUnique({ where: { userId: authUserId(req) } });
    if (!profile) throw new HttpError(404, "Student profile not found");
    const drive = await prisma.drive.findUnique({ where: { id: driveId } });
    if (!drive) throw new HttpError(404, "Drive not found");

    const result = checkEligibility(profile, toDriveDto(drive));
    if (!result.eligible) throw new HttpError(403, `You are not eligible: ${result.reason}`);

    try {
      const app = await prisma.application.create({ data: { studentId: profile.id, driveId } });
      res.status(201).json(toApplicationDto(app));
    } catch (e) {
      // The unique (studentId, driveId) index makes a double application impossible, even in a race.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new HttpError(409, "You have already applied to this drive");
      }
      throw e;
    }
  }),
);

/** TPO: every application with the student and drive, newest activity first. */
applicationsRouter.get(
  "/",
  requireAuth,
  requireRole("TPO"),
  asyncHandler(async (_req, res) => {
    const apps = await prisma.application.findMany({
      include: { drive: true, student: { include: { user: { select: { name: true, email: true } } } } },
      orderBy: { updatedAt: "desc" },
    });
    res.json(apps.map(toCandidateDto));
  }),
);

const statusBody = z.object({
  status: z.enum(["APPLIED", "ONLINE_ASSESSMENT", "TECHNICAL_INTERVIEW", "OFFER_EXTENDED", "REJECTED"]),
});

/** TPO: move a candidate to a new stage, or reject them. */
applicationsRouter.patch(
  "/:id/status",
  requireAuth,
  requireRole("TPO"),
  asyncHandler(async (req, res) => {
    const { status } = statusBody.parse(req.body);
    const existing = await prisma.application.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "Application not found");
    const updated = await prisma.application.update({
      where: { id: existing.id },
      // A pipeline stage (forward or back) sets the furthest stage reached; a rejection keeps it.
      data: { status, stageReached: status === "REJECTED" ? existing.stageReached : status },
    });
    res.json(toApplicationDto(updated));
  }),
);

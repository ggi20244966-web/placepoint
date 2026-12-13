import { Router } from "express";
import { z } from "zod";
import { toProfileDto } from "../lib/dto";
import { asyncHandler, HttpError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { BRANCHES } from "../lib/shared";
import { authUserId, requireAuth, requireRole } from "../middleware/auth";

export const profileRouter = Router();

const withUser = { user: { select: { name: true, email: true } } } as const;

profileRouter.get(
  "/me",
  requireAuth,
  requireRole("STUDENT"),
  asyncHandler(async (req, res) => {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: authUserId(req) }, include: withUser });
    if (!profile) throw new HttpError(404, "Student profile not found");
    res.json(toProfileDto(profile));
  }),
);

const patchBody = z.object({
  name: z.string().trim().min(3, "Enter your full name").max(80).optional(),
  rollNo: z.string().trim().min(5).max(20).optional(),
  branch: z.enum(BRANCHES).optional(),
  semester: z.number().int().min(1).max(8).optional(),
  batch: z.string().trim().max(20).optional(),
  cgpa: z.number().min(0, "CGPA must be between 0 and 10").max(10, "CGPA must be between 0 and 10").optional(),
  backlogs: z.number().int().min(0).max(20).optional(),
  phone: z.string().regex(/^([6-9]\d{9})?$/, "Enter a valid 10-digit mobile number").optional(),
  about: z.string().trim().max(400).optional(),
  skills: z.array(z.string().trim().min(1).max(30)).max(15).optional(),
  github: z.string().trim().max(120).optional(),
  linkedin: z.string().trim().max(120).optional(),
  resume: z
    .object({
      fileName: z.string().min(1).max(160),
      sizeKb: z.number().int().min(1).max(2048),
      uploadedAt: z.string().datetime(),
    })
    .nullable()
    .optional(),
});

profileRouter.put(
  "/me",
  requireAuth,
  requireRole("STUDENT"),
  asyncHandler(async (req, res) => {
    const userId = authUserId(req);
    const { name, resume, ...rest } = patchBody.parse(req.body);

    const updated = await prisma.$transaction(async (tx) => {
      if (name !== undefined) await tx.user.update({ where: { id: userId }, data: { name } });
      return tx.studentProfile.update({
        where: { userId },
        data: {
          ...rest,
          ...(resume === undefined
            ? {}
            : resume === null
              ? { resumeFileName: null, resumeSizeKb: null, resumeUploadedAt: null }
              : { resumeFileName: resume.fileName, resumeSizeKb: resume.sizeKb, resumeUploadedAt: new Date(resume.uploadedAt) }),
        },
        include: withUser,
      });
    });
    res.json(toProfileDto(updated));
  }),
);

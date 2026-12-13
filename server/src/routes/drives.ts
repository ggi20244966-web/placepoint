import { Router } from "express";
import { z } from "zod";
import { toDriveDto } from "../lib/dto";
import { asyncHandler, HttpError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { BRANCHES, PIPELINE, type DriveSummary } from "../lib/shared";
import { authUserId, requireAuth, requireRole } from "../middleware/auth";

export const drivesRouter = Router();

/** Anyone can read the list of drives (the landing page shows open ones before sign-in). */
drivesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const drives = await prisma.drive.findMany({ orderBy: { postedAt: "desc" } });
    res.json(drives.map(toDriveDto));
  }),
);

/** TPO only: each drive with its applicant, shortlist and offer counts. */
drivesRouter.get(
  "/summary",
  requireAuth,
  requireRole("TPO"),
  asyncHandler(async (_req, res) => {
    const drives = await prisma.drive.findMany({
      orderBy: { postedAt: "desc" },
      include: { applications: { select: { status: true, stageReached: true } } },
    });
    const out: DriveSummary[] = drives.map(({ applications, ...d }) => ({
      ...toDriveDto({ ...d }),
      applicants: applications.length,
      shortlisted: applications.filter((a) => PIPELINE.indexOf(a.stageReached) >= 1 && a.status !== "REJECTED").length,
      offers: applications.filter((a) => a.status === "OFFER_EXTENDED").length,
    }));
    res.json(out);
  }),
);

const newDrive = z
  .object({
    company: z.string().trim().min(2, "Enter the company name").max(80),
    title: z.string().trim().min(3, "Enter the role title").max(120),
    type: z.enum(["FULL_TIME", "INTERNSHIP"]),
    location: z.string().trim().max(120).default(""),
    description: z.string().trim().max(500).default(""),
    packageLpa: z.number().positive().max(200).nullable().default(null),
    stipendPerMonth: z.number().int().positive().max(1_000_000).nullable().default(null),
    minCgpa: z.number().min(0, "CGPA cutoff must be between 0 and 10").max(10, "CGPA cutoff must be between 0 and 10"),
    maxBacklogs: z.number().int().min(0).max(10),
    eligibleBranches: z.array(z.enum(BRANCHES)).min(1, "Pick at least one eligible branch"),
    techStack: z.array(z.string().trim().min(1).max(30)).max(8),
    deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid deadline"),
  })
  .superRefine((d, ctx) => {
    if (d.type === "FULL_TIME" && d.packageLpa == null) ctx.addIssue({ code: "custom", path: ["packageLpa"], message: "Enter the CTC in LPA" });
    if (d.type === "INTERNSHIP" && d.stipendPerMonth == null) ctx.addIssue({ code: "custom", path: ["stipendPerMonth"], message: "Enter the monthly stipend" });
  });

/** TPO only: publish a drive. Students see it on their next refresh. */
drivesRouter.post(
  "/",
  requireAuth,
  requireRole("TPO"),
  asyncHandler(async (req, res) => {
    const body = newDrive.parse(req.body);
    // The deadline is the last day to apply, counted in Indian Standard Time.
    const deadline = new Date(`${body.deadline}T23:59:00+05:30`);
    if (Number.isNaN(deadline.getTime())) throw new HttpError(400, "Pick a valid deadline");
    if (deadline.getTime() < Date.now()) throw new HttpError(400, "The deadline must be today or later");

    const drive = await prisma.drive.create({
      data: {
        company: body.company,
        title: body.title,
        type: body.type,
        location: body.location || "To be announced",
        description: body.description || "Details will be shared with shortlisted candidates.",
        packageLpa: body.type === "FULL_TIME" ? body.packageLpa : null,
        stipendPerMonth: body.type === "INTERNSHIP" ? body.stipendPerMonth : null,
        minCgpa: body.minCgpa,
        maxBacklogs: body.maxBacklogs,
        eligibleBranches: body.eligibleBranches,
        techStack: body.techStack,
        deadline,
        postedById: authUserId(req),
      },
    });
    res.status(201).json(toDriveDto(drive));
  }),
);

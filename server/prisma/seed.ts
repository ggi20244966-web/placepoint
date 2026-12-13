// Fills the database with the same demo campus the React app shows without a backend.
// Run with: npm run db:seed   (this clears existing rows first)

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { buildSeedDb } from "../src/lib/shared";

const prisma = new PrismaClient();

async function main() {
  const db = buildSeedDb();
  // One hash per distinct password (most demo accounts share one). Real sign-ups get their own salt.
  const hashes = new Map<string, string>();
  for (const pw of new Set(db.users.map((u) => u.password))) hashes.set(pw, await bcrypt.hash(pw, 10));
  const tpo = db.users.find((u) => u.role === "TPO");

  await prisma.application.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.drive.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.createMany({
    data: db.users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, passwordHash: hashes.get(u.password)! })),
  });

  await prisma.studentProfile.createMany({
    data: db.profiles.map((p) => ({
      id: p.id,
      userId: p.userId,
      rollNo: p.rollNo,
      branch: p.branch,
      semester: p.semester,
      batch: p.batch,
      cgpa: p.cgpa,
      backlogs: p.backlogs,
      phone: p.phone,
      about: p.about,
      skills: p.skills,
      github: p.github,
      linkedin: p.linkedin,
      resumeFileName: p.resume?.fileName ?? null,
      resumeSizeKb: p.resume?.sizeKb ?? null,
      resumeUploadedAt: p.resume ? new Date(p.resume.uploadedAt) : null,
    })),
  });

  await prisma.drive.createMany({
    data: db.drives.map((d) => ({
      id: d.id,
      company: d.company,
      title: d.title,
      type: d.type,
      location: d.location,
      description: d.description,
      packageLpa: d.packageLpa,
      stipendPerMonth: d.stipendPerMonth,
      minCgpa: d.minCgpa,
      maxBacklogs: d.maxBacklogs,
      eligibleBranches: d.eligibleBranches,
      techStack: d.techStack,
      deadline: new Date(d.deadline),
      postedAt: new Date(d.postedAt),
      postedById: tpo?.id ?? null,
    })),
  });

  await prisma.application.createMany({
    data: db.applications.map((a) => ({
      id: a.id,
      studentId: a.studentId,
      driveId: a.driveId,
      status: a.status,
      stageReached: a.stageReached,
      appliedAt: new Date(a.appliedAt),
      updatedAt: new Date(a.updatedAt),
    })),
  });

  console.log(
    `Seeded ${db.users.length} users, ${db.profiles.length} students, ${db.drives.length} drives and ${db.applications.length} applications.`,
  );
  console.log("Logins: ggi2024.4966@ggi.ac.in (your password) and tpo@ggi.edu.in (Demo@123)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

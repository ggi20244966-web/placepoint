import type { Application as DbApplication, Drive as DbDrive, StudentProfile as DbProfile, User as DbUser } from "@prisma/client";
import type { Application, CandidateRow, Drive, MyApplication, StudentProfileDto, UserDto } from "./shared";

// Database rows to the JSON shapes the React app expects (dates as ISO strings, resume as one object).

export function toUserDto(u: Pick<DbUser, "id" | "name" | "email" | "role">): UserDto {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

export function toDriveDto(d: DbDrive): Drive {
  return {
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
    deadline: d.deadline.toISOString(),
    postedAt: d.postedAt.toISOString(),
  };
}

export function toProfileDto(p: DbProfile & { user: Pick<DbUser, "name" | "email"> }): StudentProfileDto {
  return {
    id: p.id,
    userId: p.userId,
    name: p.user.name,
    email: p.user.email,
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
    resume:
      p.resumeFileName && p.resumeSizeKb != null && p.resumeUploadedAt
        ? { fileName: p.resumeFileName, sizeKb: p.resumeSizeKb, uploadedAt: p.resumeUploadedAt.toISOString() }
        : null,
  };
}

export function toApplicationDto(a: DbApplication): Application {
  return {
    id: a.id,
    studentId: a.studentId,
    driveId: a.driveId,
    status: a.status,
    stageReached: a.stageReached,
    appliedAt: a.appliedAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

export function toMyApplicationDto(a: DbApplication & { drive: DbDrive }): MyApplication {
  return { ...toApplicationDto(a), drive: toDriveDto(a.drive) };
}

export function toCandidateDto(
  a: DbApplication & { drive: DbDrive; student: DbProfile & { user: Pick<DbUser, "name" | "email"> } },
): CandidateRow {
  return { ...toApplicationDto(a), drive: toDriveDto(a.drive), student: toProfileDto(a.student) };
}

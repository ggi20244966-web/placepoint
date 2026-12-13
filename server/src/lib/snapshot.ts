import { prisma } from "./prisma";
import { toApplicationDto, toDriveDto, toProfileDto } from "./dto";
import type { Db } from "./shared";

/**
 * Loads the placement data in the same shape the React app's mock database uses, so the shared stats and
 * analytics functions give identical numbers. A campus has hundreds of rows, not millions, so this is cheap.
 */
export async function loadDb(): Promise<Db> {
  const [drives, applications, profiles] = await Promise.all([
    prisma.drive.findMany(),
    prisma.application.findMany(),
    prisma.studentProfile.findMany({ include: { user: { select: { name: true, email: true } } } }),
  ]);
  return {
    users: [],
    profiles: profiles.map(toProfileDto),
    drives: drives.map(toDriveDto),
    applications: applications.map(toApplicationDto),
  };
}

import {
  BRANCHES,
  PIPELINE,
  STAGE_LABEL,
  type Analytics,
  type Application,
  type ApplicationStatus,
  type Db,
  type PlacementStats,
} from "../types";
import { isOpen } from "./format";

const rank = (s: ApplicationStatus) => PIPELINE.indexOf(s);

/** A student counts as placed once any full-time application reaches "Offer Extended". */
export function placedStudentIds(db: Pick<Db, "drives" | "applications">): Set<string> {
  const fullTime = new Set(db.drives.filter((d) => d.type === "FULL_TIME").map((d) => d.id));
  return new Set(
    db.applications
      .filter((a) => a.status === "OFFER_EXTENDED" && fullTime.has(a.driveId))
      .map((a) => a.studentId),
  );
}

export function computeStats(db: Db, now = Date.now()): PlacementStats {
  const placed = placedStudentIds(db);
  const ftById = new Map(db.drives.map((d) => [d.id, d]));
  let highest = 0;
  for (const a of db.applications) {
    const d = ftById.get(a.driveId);
    if (a.status === "OFFER_EXTENDED" && d?.type === "FULL_TIME" && d.packageLpa) {
      highest = Math.max(highest, d.packageLpa);
    }
  }
  const total = db.profiles.length;
  return {
    totalDrives: db.drives.length,
    openDrives: db.drives.filter((d) => isOpen(d, now)).length,
    totalStudents: total,
    placedStudents: placed.size,
    placementRate: total ? Math.round((placed.size / total) * 1000) / 10 : 0,
    highestCtcLpa: highest,
    activeInternships: db.drives.filter((d) => d.type === "INTERNSHIP" && isOpen(d, now)).length,
    totalApplications: db.applications.length,
    offers: db.applications.filter((a) => a.status === "OFFER_EXTENDED").length,
  };
}

const BINS: { label: string; min: number; max: number }[] = [
  { label: "Under 5", min: 0, max: 5 },
  { label: "5 to 7", min: 5, max: 7 },
  { label: "7 to 10", min: 7, max: 10 },
  { label: "10 to 15", min: 10, max: 15 },
  { label: "15 and above", min: 15, max: Infinity },
];

export function computeAnalytics(db: Db): Analytics {
  const placed = placedStudentIds(db);
  const driveById = new Map(db.drives.map((d) => [d.id, d]));

  const branches = BRANCHES.map((branch) => {
    const students = db.profiles.filter((p) => p.branch === branch);
    return {
      branch,
      total: students.length,
      placed: students.filter((s) => placed.has(s.id)).length,
    };
  }).filter((b) => b.total > 0);

  // Each placed student counts once, at their best full-time package.
  const best = new Map<string, number>();
  for (const a of db.applications) {
    const d = driveById.get(a.driveId);
    if (a.status !== "OFFER_EXTENDED" || d?.type !== "FULL_TIME" || !d.packageLpa) continue;
    best.set(a.studentId, Math.max(best.get(a.studentId) ?? 0, d.packageLpa));
  }
  const packageBins = BINS.map((b) => ({
    label: b.label,
    count: [...best.values()].filter((v) => v >= b.min && v < b.max).length,
  }));

  const reached = (a: Application, stage: ApplicationStatus) => rank(a.stageReached) >= rank(stage);
  const funnel = PIPELINE.map((stage) => ({
    stage,
    label: STAGE_LABEL[stage],
    count: db.applications.filter((a) => reached(a, stage)).length,
  }));

  return { branches, packageBins, funnel };
}

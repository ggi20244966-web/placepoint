// The eligibility rules, analytics maths and demo data are plain TypeScript with no browser code.
// The React app and this API import the same files, so a rule changed once changes everywhere.

export { checkEligibility } from "../../../client/src/lib/eligibility";
export { computeAnalytics, computeStats } from "../../../client/src/lib/analytics";
export { buildSeedDb, DEMO_PASSWORD, DEMO_STUDENT_EMAIL, DEMO_TPO_EMAIL } from "../../../client/src/data/seed";
export { BRANCHES, PIPELINE } from "../../../client/src/types";
export type {
  Analytics,
  Application,
  ApplicationStatus,
  Branch,
  CandidateRow,
  Db,
  Drive,
  DriveSummary,
  DriveType,
  MyApplication,
  PlacementStats,
  Role,
  Session,
  StudentProfile as StudentProfileDto,
  User as UserDto,
} from "../../../client/src/types";

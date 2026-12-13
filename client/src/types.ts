// Shared domain types. The Express/Prisma backend returns exactly these shapes,
// and the local mock API produces them too, so the UI never knows which one it talks to.

export type Role = "STUDENT" | "TPO";
export type DriveType = "FULL_TIME" | "INTERNSHIP";

export const BRANCHES = ["CSE", "IT", "ECE", "EE", "ME", "CE"] as const;
export type Branch = (typeof BRANCHES)[number];

export const BRANCH_NAMES: Record<Branch, string> = {
  CSE: "Computer Science & Engineering",
  IT: "Information Technology",
  ECE: "Electronics & Communication",
  EE: "Electrical Engineering",
  ME: "Mechanical Engineering",
  CE: "Civil Engineering",
};

export type ApplicationStatus =
  | "APPLIED"
  | "ONLINE_ASSESSMENT"
  | "TECHNICAL_INTERVIEW"
  | "OFFER_EXTENDED"
  | "REJECTED";

/** The four forward stages of the hiring pipeline, in order. */
export const PIPELINE: ApplicationStatus[] = [
  "APPLIED",
  "ONLINE_ASSESSMENT",
  "TECHNICAL_INTERVIEW",
  "OFFER_EXTENDED",
];

/** Stage names as the student sees them in the tracker. */
export const STAGE_LABEL: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  ONLINE_ASSESSMENT: "Online Assessment",
  TECHNICAL_INTERVIEW: "Technical Interview",
  OFFER_EXTENDED: "Offer Extended",
  REJECTED: "Not Selected",
};

/** Short badge wording used in tables and cards. */
export const BADGE_LABEL: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  ONLINE_ASSESSMENT: "Shortlisted",
  TECHNICAL_INTERVIEW: "Interview Scheduled",
  OFFER_EXTENDED: "Selected",
  REJECTED: "Not Selected",
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface ResumeMeta {
  fileName: string;
  sizeKb: number;
  uploadedAt: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  rollNo: string;
  branch: Branch;
  semester: number;
  batch: string;
  cgpa: number;
  backlogs: number;
  phone: string;
  about: string;
  skills: string[];
  github: string;
  linkedin: string;
  resume: ResumeMeta | null;
}

export interface Drive {
  id: string;
  company: string;
  title: string;
  type: DriveType;
  location: string;
  description: string;
  /** CTC in lakhs per annum. Set for full-time drives. */
  packageLpa: number | null;
  /** Monthly stipend in rupees. Set for internships. */
  stipendPerMonth: number | null;
  minCgpa: number;
  maxBacklogs: number;
  eligibleBranches: Branch[];
  techStack: string[];
  deadline: string;
  postedAt: string;
}

export interface Application {
  id: string;
  studentId: string;
  driveId: string;
  status: ApplicationStatus;
  /** Furthest forward stage reached, kept even after a rejection. */
  stageReached: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
}

export interface MyApplication extends Application {
  drive: Drive;
}

export interface CandidateRow extends Application {
  student: StudentProfile;
  drive: Drive;
}

export interface DriveSummary extends Drive {
  applicants: number;
  shortlisted: number;
  offers: number;
}

export interface PlacementStats {
  totalDrives: number;
  openDrives: number;
  totalStudents: number;
  placedStudents: number;
  placementRate: number;
  highestCtcLpa: number;
  activeInternships: number;
  totalApplications: number;
  offers: number;
}

export interface Analytics {
  branches: { branch: Branch; total: number; placed: number }[];
  packageBins: { label: string; count: number }[];
  funnel: { stage: ApplicationStatus; label: string; count: number }[];
}

export interface Session {
  token: string;
  user: User;
}

export interface NewDriveInput {
  company: string;
  title: string;
  type: DriveType;
  location: string;
  description: string;
  packageLpa: number | null;
  stipendPerMonth: number | null;
  minCgpa: number;
  maxBacklogs: number;
  eligibleBranches: Branch[];
  techStack: string[];
  /** yyyy-mm-dd, the last day to apply. */
  deadline: string;
}

export type ProfilePatch = Partial<
  Omit<StudentProfile, "id" | "userId" | "email">
>;

export interface Api {
  login(email: string, password: string): Promise<Session>;
  demoLogin(role: Role): Promise<Session>;
  me(): Promise<Session | null>;
  logout(): Promise<void>;
  getStats(): Promise<PlacementStats>;
  getDrives(): Promise<Drive[]>;
  getProfile(): Promise<StudentProfile>;
  updateProfile(patch: ProfilePatch): Promise<StudentProfile>;
  getMyApplications(): Promise<MyApplication[]>;
  apply(driveId: string): Promise<Application>;
  getDriveSummaries(): Promise<DriveSummary[]>;
  createDrive(input: NewDriveInput): Promise<Drive>;
  getStudents(): Promise<StudentProfile[]>;
  getCandidates(): Promise<CandidateRow[]>;
  setApplicationStatus(id: string, status: ApplicationStatus): Promise<Application>;
  getAnalytics(): Promise<Analytics>;
  resetDemo(): Promise<void>;
}

/** The in-browser database used by the mock API. */
export interface MockUser extends User {
  password: string;
}

export interface Db {
  users: MockUser[];
  profiles: StudentProfile[];
  drives: Drive[];
  applications: Application[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

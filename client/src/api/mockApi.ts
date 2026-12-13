import {
  ApiError,
  type Api,
  type Application,
  type ApplicationStatus,
  type CandidateRow,
  type Db,
  type Drive,
  type DriveSummary,
  type MyApplication,
  type NewDriveInput,
  type ProfilePatch,
  type Role,
  type Session,
  type StudentProfile,
  PIPELINE,
} from "../types";
import {
  buildSeedDb,
  DEMO_PASSWORD,
  STUDENT_PASSWORD,
  DEMO_STUDENT_EMAIL,
  DEMO_TPO_EMAIL,
} from "../data/seed";
import { checkEligibility } from "../lib/eligibility";
import { computeAnalytics, computeStats } from "../lib/analytics";
import { PHONE_RE } from "../lib/profile";
import { dataBus } from "./bus";
import { getSession, setSession } from "./session";

/**
 * The local stand-in for the Express API. It keeps the whole database in localStorage,
 * enforces the same rules as the server (roles, eligibility, duplicate applications),
 * and returns the same JSON shapes, so the UI works with no backend running.
 */

const KEY = "placepoint.db.v3";
const MAX_AGE_MS = 4 * 86_400_000; // re-seed after 4 days so deadlines never look stale

interface Stored {
  seededAt: number;
  db: Db;
}

let cache: Stored | null = null;

function readStore(): Stored | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed?.db?.drives || !parsed.seededAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

function load(): Db {
  if (!cache) cache = readStore();
  if (!cache || Date.now() - cache.seededAt > MAX_AGE_MS) {
    cache = { seededAt: Date.now(), db: buildSeedDb() };
    persist();
  }
  return cache.db;
}

function persist(): void {
  if (!cache) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* in-memory copy keeps the demo running */
  }
}

function commit(): void {
  persist();
  dataBus.emit();
}

// Another browser tab changed the data (for example the TPO posted a drive): refresh from storage.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      dataBus.emit();
    }
  });
}

const wait = (ms = 70) => new Promise<void>((r) => setTimeout(r, ms));

function currentUser(db: Db, role?: Role) {
  const s = getSession();
  const user = s ? db.users.find((u) => u.id === s.user.id) : undefined;
  if (!user) throw new ApiError("Please sign in to continue", 401);
  if (role && user.role !== role) throw new ApiError("You do not have access to this action", 403);
  return user;
}

function currentProfile(db: Db): StudentProfile {
  const user = currentUser(db, "STUDENT");
  const p = db.profiles.find((x) => x.userId === user.id);
  if (!p) throw new ApiError("Student profile not found", 404);
  return p;
}

function makeSession(db: Db, userId: string): Session {
  const u = db.users.find((x) => x.id === userId)!;
  const session: Session = {
    token: `local-demo-token.${u.id}.${Date.now()}`,
    user: { id: u.id, name: u.name, email: u.email, role: u.role },
  };
  setSession(session);
  return session;
}

function validateDrive(input: NewDriveInput): void {
  if (input.company.trim().length < 2) throw new ApiError("Enter the company name");
  if (input.title.trim().length < 3) throw new ApiError("Enter the role title");
  if (!(input.minCgpa >= 0 && input.minCgpa <= 10)) throw new ApiError("CGPA cutoff must be between 0 and 10");
  if (!(input.maxBacklogs >= 0 && input.maxBacklogs <= 10)) throw new ApiError("Backlogs allowed must be between 0 and 10");
  if (input.eligibleBranches.length === 0) throw new ApiError("Pick at least one eligible branch");
  if (input.type === "FULL_TIME" && !((input.packageLpa ?? 0) > 0)) throw new ApiError("Enter the CTC in LPA");
  if (input.type === "INTERNSHIP" && !((input.stipendPerMonth ?? 0) > 0)) throw new ApiError("Enter the monthly stipend");
  const end = new Date(`${input.deadline}T23:59:00`);
  if (!input.deadline || Number.isNaN(end.getTime())) throw new ApiError("Pick a valid deadline");
  if (end.getTime() < Date.now()) throw new ApiError("The deadline must be today or later");
}

export const mockApi: Api = {
  async login(email, password) {
    await wait();
    const db = load();
    const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== password) throw new ApiError("Invalid email or password", 401);
    const s = makeSession(db, u.id);
    dataBus.emit();
    return s;
  },

  async demoLogin(role) {
    await wait(40);
    const db = load();
    const email = role === "TPO" ? DEMO_TPO_EMAIL : DEMO_STUDENT_EMAIL;
    const u = db.users.find((x) => x.email === email)!;
    const s = makeSession(db, u.id);
    dataBus.emit();
    return s;
  },

  async me() {
    const db = load();
    const s = getSession();
    if (!s) return null;
    const u = db.users.find((x) => x.id === s.user.id);
    if (!u) {
      setSession(null);
      return null;
    }
    return s;
  },

  async logout() {
    setSession(null);
    dataBus.emit();
  },

  async getStats() {
    await wait(30);
    return computeStats(load());
  },

  async getDrives() {
    await wait(30);
    return [...load().drives].sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  },

  async getProfile() {
    await wait(30);
    return currentProfile(load());
  },

  async updateProfile(patch: ProfilePatch) {
    await wait();
    const db = load();
    const p = currentProfile(db);
    if (patch.name !== undefined && patch.name.trim().length < 3) throw new ApiError("Enter your full name");
    if (patch.cgpa !== undefined && !(patch.cgpa >= 0 && patch.cgpa <= 10)) throw new ApiError("CGPA must be between 0 and 10");
    if (patch.backlogs !== undefined && !(patch.backlogs >= 0 && patch.backlogs <= 20)) throw new ApiError("Backlogs must be between 0 and 20");
    if (patch.phone !== undefined && patch.phone.trim() !== "" && !PHONE_RE.test(patch.phone.trim()))
      throw new ApiError("Enter a valid 10-digit mobile number");
    Object.assign(p, patch);
    if (patch.name) {
      const u = db.users.find((x) => x.id === p.userId);
      if (u) u.name = patch.name;
      const s = getSession();
      if (s) setSession({ ...s, user: { ...s.user, name: patch.name } });
    }
    commit();
    return p;
  },

  async getMyApplications() {
    await wait(30);
    const db = load();
    const p = currentProfile(db);
    return db.applications
      .filter((a) => a.studentId === p.id)
      .map<MyApplication>((a) => ({ ...a, drive: db.drives.find((d) => d.id === a.driveId)! }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async apply(driveId) {
    await wait();
    const db = load();
    const p = currentProfile(db);
    const drive = db.drives.find((d) => d.id === driveId);
    if (!drive) throw new ApiError("Drive not found", 404);
    if (db.applications.some((a) => a.studentId === p.id && a.driveId === driveId))
      throw new ApiError("You have already applied to this drive", 409);
    const e = checkEligibility(p, drive);
    if (!e.eligible) throw new ApiError(`You are not eligible: ${e.reason}`, 403);
    const now = new Date().toISOString();
    const app: Application = {
      id: `a-${p.id}-${driveId}`,
      studentId: p.id,
      driveId,
      status: "APPLIED",
      stageReached: "APPLIED",
      appliedAt: now,
      updatedAt: now,
    };
    db.applications.push(app);
    commit();
    return app;
  },

  async getDriveSummaries() {
    await wait(30);
    const db = load();
    currentUser(db, "TPO");
    return db.drives
      .map<DriveSummary>((d) => {
        const apps = db.applications.filter((a) => a.driveId === d.id);
        return {
          ...d,
          applicants: apps.length,
          shortlisted: apps.filter((a) => PIPELINE.indexOf(a.stageReached) >= 1 && a.status !== "REJECTED").length,
          offers: apps.filter((a) => a.status === "OFFER_EXTENDED").length,
        };
      })
      .sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  },

  async createDrive(input: NewDriveInput) {
    await wait();
    const db = load();
    currentUser(db, "TPO");
    validateDrive(input);
    const deadline = new Date(`${input.deadline}T23:59:00`);
    const drive: Drive = {
      id: `d-${Date.now().toString(36)}`,
      company: input.company.trim(),
      title: input.title.trim(),
      type: input.type,
      location: input.location.trim() || "To be announced",
      description: input.description.trim() || "Details will be shared with shortlisted candidates.",
      packageLpa: input.type === "FULL_TIME" ? input.packageLpa : null,
      stipendPerMonth: input.type === "INTERNSHIP" ? input.stipendPerMonth : null,
      minCgpa: input.minCgpa,
      maxBacklogs: input.maxBacklogs,
      eligibleBranches: input.eligibleBranches,
      techStack: input.techStack,
      deadline: deadline.toISOString(),
      postedAt: new Date().toISOString(),
    };
    db.drives.push(drive);
    commit();
    return drive;
  },

  async getStudents() {
    await wait(30);
    const db = load();
    currentUser(db, "TPO");
    return db.profiles;
  },

  async getCandidates() {
    await wait(30);
    const db = load();
    currentUser(db, "TPO");
    return db.applications.map<CandidateRow>((a) => ({
      ...a,
      student: db.profiles.find((p) => p.id === a.studentId)!,
      drive: db.drives.find((d) => d.id === a.driveId)!,
    }));
  },

  async setApplicationStatus(id, status: ApplicationStatus) {
    await wait(40);
    const db = load();
    currentUser(db, "TPO");
    const app = db.applications.find((a) => a.id === id);
    if (!app) throw new ApiError("Application not found", 404);
    app.status = status;
    // Moving to a pipeline stage (forward or back via Undo) sets the furthest stage reached. A rejection keeps it.
    if (status !== "REJECTED") app.stageReached = status;
    app.updatedAt = new Date().toISOString();
    commit();
    return app;
  },

  async getAnalytics() {
    await wait(30);
    const db = load();
    currentUser(db, "TPO");
    return computeAnalytics(db);
  },

  async resetDemo() {
    await wait(40);
    const s = getSession();
    cache = { seededAt: Date.now(), db: buildSeedDb() };
    if (s && !cache.db.users.some((u) => u.id === s.user.id)) setSession(null);
    commit();
  },
};

export const DEMO_CREDENTIALS = {
  student: { email: DEMO_STUDENT_EMAIL, password: STUDENT_PASSWORD },
  tpo: { email: DEMO_TPO_EMAIL, password: DEMO_PASSWORD },
};

import type { Branch, Drive, StudentProfile } from "../types";

export type CheckKey = "cgpa" | "backlogs" | "branch" | "deadline";

export interface EligibilityCheck {
  key: CheckKey;
  label: string;
  passed: boolean;
  detail: string;
}

export interface Eligibility {
  eligible: boolean;
  /** The deadline has passed. */
  closed: boolean;
  checks: EligibilityCheck[];
  /** Which academic criteria failed (never includes the deadline). */
  failed: Exclude<CheckKey, "deadline">[];
  /** One short sentence explaining the first problem, or "You meet every criterion". */
  reason: string;
}

type Candidate = Pick<StudentProfile, "cgpa" | "backlogs" | "branch">;

const FAIL_WORD: Record<Exclude<CheckKey, "deadline">, string> = {
  cgpa: "CGPA",
  backlogs: "Backlog",
  branch: "Branch",
};

/**
 * The eligibility engine. One pure function, used by the student feed, the drive
 * detail panel, the apply guard, the TPO "eligible students" counter and the seed.
 * The Express API runs the same rules before it accepts an application.
 */
export function checkEligibility(
  student: Candidate,
  drive: Pick<Drive, "minCgpa" | "maxBacklogs" | "eligibleBranches" | "deadline">,
  opts: { now?: number; ignoreDeadline?: boolean } = {},
): Eligibility {
  const now = opts.now ?? Date.now();
  const cgpaOk = student.cgpa >= drive.minCgpa;
  const backlogOk = student.backlogs <= drive.maxBacklogs;
  const branchOk = drive.eligibleBranches.includes(student.branch as Branch);
  const open = opts.ignoreDeadline ? true : new Date(drive.deadline).getTime() >= now;

  const checks: EligibilityCheck[] = [
    {
      key: "cgpa",
      label: `CGPA of ${drive.minCgpa.toFixed(1)} or above`,
      passed: cgpaOk,
      detail: `You have ${student.cgpa.toFixed(2)}`,
    },
    {
      key: "backlogs",
      label:
        drive.maxBacklogs === 0
          ? "No active backlogs"
          : `At most ${drive.maxBacklogs} active backlog${drive.maxBacklogs > 1 ? "s" : ""}`,
      passed: backlogOk,
      detail: `You have ${student.backlogs}`,
    },
    {
      key: "branch",
      label: `Branch: ${drive.eligibleBranches.join(", ")}`,
      passed: branchOk,
      detail: `You are in ${student.branch}`,
    },
    {
      key: "deadline",
      label: "Applications still open",
      passed: open,
      detail: open ? "Deadline not reached" : "Deadline has passed",
    },
  ];

  const failed: Eligibility["failed"] = [];
  if (!cgpaOk) failed.push("cgpa");
  if (!backlogOk) failed.push("backlogs");
  if (!branchOk) failed.push("branch");

  let reason = "You meet every criterion";
  if (!open) reason = "The application deadline has passed";
  else if (!cgpaOk) reason = `Needs CGPA ${drive.minCgpa.toFixed(1)}, you have ${student.cgpa.toFixed(2)}`;
  else if (!backlogOk)
    reason = `Allows ${drive.maxBacklogs} backlog${drive.maxBacklogs === 1 ? "" : "s"}, you have ${student.backlogs}`;
  else if (!branchOk) reason = `Open to ${drive.eligibleBranches.join(", ")} only`;

  return {
    eligible: failed.length === 0 && open,
    closed: !open,
    checks,
    failed,
    reason,
  };
}

/** Badge text: "Eligible", "Closed" or "Not Eligible (CGPA / Backlog criteria)". */
export function eligibilityLabel(e: Eligibility): string {
  if (e.eligible) return "Eligible";
  if (e.failed.length === 0 && e.closed) return "Closed";
  const words = e.failed.map((k) => FAIL_WORD[k]).join(" / ");
  return `Not Eligible (${words} criteria)`;
}

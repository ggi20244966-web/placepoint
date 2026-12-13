import type { Drive } from "../types";

const DAY = 86_400_000;

function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Whole calendar days from today to the deadline. 0 means it closes today. */
export function daysLeft(deadlineIso: string, now = Date.now()): number {
  return Math.round((startOfDay(new Date(deadlineIso).getTime()) - startOfDay(now)) / DAY);
}

export function isOpen(drive: Pick<Drive, "deadline">, now = Date.now()): boolean {
  return new Date(drive.deadline).getTime() >= now;
}

export function deadlineLabel(deadlineIso: string, now = Date.now()): string {
  if (new Date(deadlineIso).getTime() < now) return "Closed";
  const d = daysLeft(deadlineIso, now);
  if (d <= 0) return "Closes today";
  if (d === 1) return "1 day left";
  return `${d} days left`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatShortDate(iso);
}

function trimNumber(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export function formatLpa(n: number): string {
  return `₹${trimNumber(n)} LPA`;
}

export function formatStipend(n: number): string {
  return `₹${n.toLocaleString("en-IN")}/mo`;
}

/** The pay line shown on a drive: "₹9.5 LPA" or "₹60,000/mo". */
export function drivePay(d: Pick<Drive, "type" | "packageLpa" | "stipendPerMonth">): string {
  if (d.type === "FULL_TIME" && d.packageLpa != null) return formatLpa(d.packageLpa);
  if (d.stipendPerMonth != null) return formatStipend(d.stipendPerMonth);
  return "Not disclosed";
}

/** Pay as lakhs per year so full-time and internship drives can be compared and filtered together. */
export function annualLpa(d: Pick<Drive, "type" | "packageLpa" | "stipendPerMonth">): number {
  if (d.type === "FULL_TIME") return d.packageLpa ?? 0;
  return ((d.stipendPerMonth ?? 0) * 12) / 100_000;
}

export function typeLabel(t: Drive["type"]): string {
  return t === "FULL_TIME" ? "Full-time" : "Internship";
}

export function initials(name: string): string {
  const parts = name
    .replace(/^(dr|er|mr|ms|mrs)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

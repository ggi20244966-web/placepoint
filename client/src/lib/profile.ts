import type { StudentProfile } from "../types";

export interface CompletenessItem {
  key: string;
  label: string;
  done: boolean;
  hint: string;
}

type Draft = Pick<
  StudentProfile,
  "name" | "rollNo" | "branch" | "cgpa" | "phone" | "about" | "skills" | "github" | "linkedin" | "resume"
>;

export const PHONE_RE = /^[6-9]\d{9}$/;

/** Ten checks worth ten points each. */
export function completenessItems(p: Draft): CompletenessItem[] {
  return [
    { key: "name", label: "Full name", done: p.name.trim().length >= 3, hint: "Add your full name" },
    { key: "roll", label: "Roll number", done: p.rollNo.trim().length >= 5, hint: "Add your college roll number" },
    { key: "branch", label: "Branch", done: !!p.branch, hint: "Choose your branch" },
    { key: "cgpa", label: "CGPA", done: p.cgpa > 0, hint: "Enter your latest CGPA" },
    { key: "phone", label: "Mobile number", done: PHONE_RE.test(p.phone.trim()), hint: "Add a 10-digit mobile number" },
    { key: "about", label: "About you", done: p.about.trim().length >= 40, hint: "Write at least 40 characters about yourself" },
    { key: "skills", label: "Skills (4 or more)", done: p.skills.length >= 4, hint: "Add at least 4 skills" },
    { key: "github", label: "GitHub link", done: p.github.trim().length > 0, hint: "Link your GitHub profile" },
    { key: "linkedin", label: "LinkedIn link", done: p.linkedin.trim().length > 0, hint: "Link your LinkedIn profile" },
    { key: "resume", label: "Resume PDF", done: p.resume != null, hint: "Upload your resume as a PDF" },
  ];
}

export function completenessPercent(p: Draft): number {
  const items = completenessItems(p);
  return Math.round((items.filter((i) => i.done).length / items.length) * 100);
}

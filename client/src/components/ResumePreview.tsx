import { FileText } from "lucide-react";
import { COLLEGE } from "../data/seed";
import { BRANCH_NAMES, type StudentProfile } from "../types";
import { TechTag } from "./ui";

/** A one-page resume built live from the profile fields. It updates as the student types. */
export function ResumePreview({ p }: { p: StudentProfile }) {
  const contact = [p.email, p.phone].filter(Boolean);
  const links = [p.github, p.linkedin].filter(Boolean);

  return (
    <div className="rounded-lg border border-line bg-white p-5 shadow-card sm:p-6" aria-label="Resume preview">
      <header className="border-b border-line pb-3">
        <h3 className="font-display text-xl font-extrabold text-ink">{p.name || "Your name"}</h3>
        <p className="mt-0.5 text-[13px] text-muted">
          B.Tech {BRANCH_NAMES[p.branch]} &middot; Batch {p.batch}
        </p>
        {contact.length > 0 && <p className="mt-2 break-words font-mono text-xs text-ink">{contact.join("  |  ")}</p>}
        {links.length > 0 && <p className="mt-1 break-words font-mono text-xs text-brand-700">{links.join("  |  ")}</p>}
      </header>

      <section className="mt-3">
        <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-faint">Education</h4>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
          <p className="min-w-0 font-semibold text-ink">
            {COLLEGE.name} ({COLLEGE.university})
          </p>
          <p className="font-mono text-[13px] font-bold text-ink">CGPA {p.cgpa ? p.cgpa.toFixed(2) : "0.00"}</p>
        </div>
        <p className="text-xs text-muted">
          Semester {p.semester} &middot; {p.backlogs === 0 ? "No active backlogs" : `${p.backlogs} active backlog${p.backlogs > 1 ? "s" : ""}`}
        </p>
      </section>

      {p.about.trim() && (
        <section className="mt-3">
          <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-faint">Summary</h4>
          <p className="mt-1 text-sm leading-5 text-ink">{p.about}</p>
        </section>
      )}

      <section className="mt-3">
        <h4 className="text-[11px] font-bold uppercase tracking-[0.12em] text-faint">Skills</h4>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {p.skills.length ? p.skills.map((s) => <TechTag key={s}>{s}</TechTag>) : <p className="text-xs text-muted">No skills added yet</p>}
        </div>
      </section>

      <footer className="mt-4 flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted">
        <FileText className="size-4 shrink-0" aria-hidden />
        {p.resume ? (
          <span className="min-w-0 break-words">
            <span className="font-semibold text-ink">{p.resume.fileName}</span> &middot; {p.resume.sizeKb} KB uploaded
          </span>
        ) : (
          <span>No PDF uploaded yet</span>
        )}
      </footer>
    </div>
  );
}

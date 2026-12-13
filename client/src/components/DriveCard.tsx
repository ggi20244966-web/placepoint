import { CalendarClock, Check, CheckCircle2, MapPin, XCircle } from "lucide-react";
import { checkEligibility, eligibilityLabel, type Eligibility } from "../lib/eligibility";
import { deadlineLabel, drivePay, formatDate, typeLabel } from "../lib/format";
import type { Application, Drive, StudentProfile } from "../types";
import { Badge, Button, Modal, Monogram, Spinner, StatusBadge, TechTag, cx } from "./ui";

export interface ApplyState {
  label: string;
  disabled: boolean;
  reason: string | null;
  eligibility: Eligibility;
}

/** What the Apply button should say and whether it may be pressed. */
export function applyState(drive: Drive, profile: StudentProfile, applied: Application | undefined): ApplyState {
  const eligibility = checkEligibility(profile, drive);
  if (applied) return { label: "Applied", disabled: true, reason: null, eligibility };
  if (eligibility.closed) return { label: "Closed", disabled: true, reason: eligibility.reason, eligibility };
  if (!eligibility.eligible) return { label: "Not eligible", disabled: true, reason: eligibility.reason, eligibility };
  return { label: "Apply now", disabled: false, reason: null, eligibility };
}

function EligibilityBadge({ e }: { e: Eligibility }) {
  if (e.eligible)
    return (
      <Badge tone="ok" dot={false}>
        <Check className="size-3" aria-hidden /> Eligible
      </Badge>
    );
  if (e.closed && e.failed.length === 0) return <Badge tone="neutral">Closed</Badge>;
  return <Badge tone="danger">{eligibilityLabel(e)}</Badge>;
}

export function DriveCard({
  drive,
  profile,
  application,
  busy,
  onOpen,
  onApply,
  onTrack,
}: {
  drive: Drive;
  profile: StudentProfile;
  application: Application | undefined;
  busy: boolean;
  onOpen: (d: Drive) => void;
  onApply: (d: Drive) => void;
  onTrack: () => void;
}) {
  const st = applyState(drive, profile, application);
  const left = deadlineLabel(drive.deadline);
  const urgent = !st.eligibility.closed && /^(Closes today|1 day|2 days|3 days)/.test(left);

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-line bg-card p-4 shadow-card transition-shadow hover:shadow-pop sm:p-5">
      <div className="flex items-start gap-3">
        <Monogram name={drive.company} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-bold text-ink">{drive.company}</h3>
          <p className="truncate text-sm text-muted">{drive.title}</p>
        </div>
        <Badge tone={drive.type === "FULL_TIME" ? "brand" : "warn"} dot={false}>
          {typeLabel(drive.type)}
        </Badge>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-mono text-lg font-bold text-ink">{drivePay(drive)}</p>
        <p className="font-mono text-xs text-muted">
          CGPA {drive.minCgpa.toFixed(1)}+ &middot; {drive.maxBacklogs === 0 ? "no backlogs" : `up to ${drive.maxBacklogs} backlog${drive.maxBacklogs > 1 ? "s" : ""}`}
        </p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5" aria-hidden /> {drive.location}
        </span>
        <span className={cx("inline-flex items-center gap-1.5", urgent && "font-semibold text-warn-700")}>
          <CalendarClock className="size-3.5" aria-hidden /> {left}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {drive.techStack.slice(0, 4).map((t) => (
          <TechTag key={t}>{t}</TechTag>
        ))}
        {drive.techStack.length > 4 && <TechTag>+{drive.techStack.length - 4}</TechTag>}
      </div>

      <div className="mt-auto pt-4">
        {st.reason && !application && <p className="mb-3 text-[13px] text-muted">{st.reason}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          {application ? <StatusBadge status={application.status} /> : <EligibilityBadge e={st.eligibility} />}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => onOpen(drive)}>
              Details
            </Button>
            {application ? (
              <Button variant="secondary" size="sm" onClick={onTrack}>
                Track
              </Button>
            ) : (
              <Button size="sm" disabled={st.disabled || busy} onClick={() => onApply(drive)}>
                {busy ? <Spinner /> : null}
                {st.label}
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function DriveDetail({
  drive,
  profile,
  application,
  busy,
  onClose,
  onApply,
}: {
  drive: Drive | null;
  profile: StudentProfile;
  application: Application | undefined;
  busy: boolean;
  onClose: () => void;
  onApply: (d: Drive) => void;
}) {
  if (!drive) return null;
  const st = applyState(drive, profile, application);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`${drive.company}: ${drive.title}`}
      subtitle={`${typeLabel(drive.type)} in ${drive.location}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button disabled={st.disabled || busy} onClick={() => onApply(drive)}>
            {busy ? <Spinner /> : null}
            {st.label}
          </Button>
        </>
      }
    >
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [drive.type === "FULL_TIME" ? "CTC" : "Stipend", drivePay(drive)],
          ["CGPA cutoff", drive.minCgpa.toFixed(1)],
          ["Apply by", formatDate(drive.deadline)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-surface px-4 py-3">
            <dt className="text-xs font-medium text-muted">{k}</dt>
            <dd className="mt-0.5 font-mono text-base font-bold text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-5 text-sm leading-6 text-ink">{drive.description}</p>

      <h3 className="mb-2 mt-6 font-display text-sm font-bold text-ink">Your eligibility</h3>
      <ul className="divide-y divide-line rounded-lg border border-line">
        {st.eligibility.checks.map((c) => (
          <li key={c.key} className="flex items-start gap-3 px-4 py-3">
            {c.passed ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok-700" aria-label="Met" />
            ) : (
              <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Not met" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{c.label}</p>
              <p className="text-xs text-muted">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <h3 className="mb-2 mt-6 font-display text-sm font-bold text-ink">Tech stack</h3>
      <div className="flex flex-wrap gap-1.5">
        {drive.techStack.map((t) => (
          <TechTag key={t}>{t}</TechTag>
        ))}
      </div>
    </Modal>
  );
}

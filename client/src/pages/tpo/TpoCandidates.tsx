import { useMemo, useRef, useState } from "react";
import { Copy, Download, Users } from "lucide-react";
import { api } from "../../api";
import { Avatar, Button, Card, EmptyState, ErrorNote, Modal, PageHeader, Skeleton, StatusBadge, TechTag, cx, inputCls, selectCls } from "../../components/ui";
import { downloadTextFile, toCsv } from "../../lib/csv";
import { formatDate } from "../../lib/format";
import { takeFocus } from "../../state/focus";
import { useToast } from "../../state/toast";
import { errorMessage, useQuery } from "../../state/useQuery";
import { BADGE_LABEL, PIPELINE, type ApplicationStatus, type CandidateRow } from "../../types";

type StatusFilter = "ALL" | "SHORTLISTED" | ApplicationStatus;

/** The next action for a candidate, as one button. */
const NEXT: Partial<Record<ApplicationStatus, { to: ApplicationStatus; label: string }>> = {
  APPLIED: { to: "ONLINE_ASSESSMENT", label: "Shortlist" },
  ONLINE_ASSESSMENT: { to: "TECHNICAL_INTERVIEW", label: "Interview" },
  TECHNICAL_INTERVIEW: { to: "OFFER_EXTENDED", label: "Offer" },
};

/** "Shortlisted" means past the first stage and not rejected. */
function isShortlisted(r: CandidateRow): boolean {
  return r.status !== "REJECTED" && r.status !== "APPLIED";
}

export function TpoCandidates() {
  const toast = useToast();
  const q = useQuery(() => api.getCandidates());
  const drivesQ = useQuery(() => api.getDriveSummaries());

  const [driveId, setDriveId] = useState<string>(() => takeFocus("candidates") ?? "ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [minCgpa, setMinCgpa] = useState(0);
  const [skill, setSkill] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exportData, setExportData] = useState<{ fileName: string; csv: string; count: number } | null>(null);
  const csvRef = useRef<HTMLTextAreaElement>(null);

  const rows = q.data;

  const filtered = useMemo(() => {
    if (!rows) return [];
    const sk = skill.trim().toLowerCase();
    return rows
      .filter((r) => {
        if (driveId !== "ALL" && r.driveId !== driveId) return false;
        if (status === "SHORTLISTED" ? !isShortlisted(r) : status !== "ALL" && r.status !== status) return false;
        if (r.student.cgpa < minCgpa) return false;
        if (sk && !`${r.student.name} ${r.student.rollNo} ${r.student.skills.join(" ")}`.toLowerCase().includes(sk)) return false;
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.student.cgpa - a.student.cgpa);
  }, [rows, driveId, status, minCgpa, skill]);

  const error = q.error ?? drivesQ.error;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!rows || !drivesQ.data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const drives = drivesQ.data;
  const filtersOn = driveId !== "ALL" || status !== "ALL" || minCgpa > 0 || skill !== "";
  const clear = () => {
    setDriveId("ALL");
    setStatus("ALL");
    setMinCgpa(0);
    setSkill("");
  };

  const move = async (r: CandidateRow, to: ApplicationStatus) => {
    setBusyId(r.id);
    try {
      await api.setApplicationStatus(r.id, to);
      toast.success(`${r.student.name}: ${BADGE_LABEL[to]} for ${r.drive.company}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = () => {
    const list = filtered.filter(isShortlisted);
    if (list.length === 0) {
      toast.error("No shortlisted candidates in this view. Shortlist someone first, or widen the filters.");
      return;
    }
    const csv = toCsv(
      ["Name", "Roll number", "Branch", "CGPA", "Backlogs", "Email", "Phone", "Skills", "Company", "Role", "Status", "Applied on"],
      list.map((r) => [
        r.student.name,
        r.student.rollNo,
        r.student.branch,
        r.student.cgpa.toFixed(2),
        r.student.backlogs,
        r.student.email,
        r.student.phone,
        r.student.skills.join("; "),
        r.drive.company,
        r.drive.title,
        BADGE_LABEL[r.status],
        formatDate(r.appliedAt),
      ]),
    );
    const name = driveId === "ALL" ? "all-drives" : (drives.find((d) => d.id === driveId)?.company ?? "drive").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    setExportData({ fileName: `shortlisted-${name}.csv`, csv, count: list.length });
  };

  const copyCsv = async () => {
    if (!exportData) return;
    try {
      await navigator.clipboard.writeText(exportData.csv);
      toast.success("CSV copied. Paste it into Excel or Google Sheets.");
    } catch {
      csvRef.current?.select();
      toast.info("Press Ctrl+C (or Cmd+C) to copy the selected CSV");
    }
  };

  const downloadCsv = () => {
    if (!exportData) return;
    downloadTextFile(exportData.fileName, exportData.csv);
    toast.info(`Download started: ${exportData.fileName}. If nothing arrives, use Copy CSV.`);
  };

  const actions = (r: CandidateRow) => {
    const next = NEXT[r.status];
    const busy = busyId === r.id;
    return (
      <>
        {next && (
          <Button size="sm" variant={next.to === "OFFER_EXTENDED" ? "success" : "primary"} disabled={busy} onClick={() => void move(r, next.to)}>
            {next.label}
          </Button>
        )}
        {r.status !== "REJECTED" && r.status !== "OFFER_EXTENDED" && (
          <Button size="sm" variant="danger" disabled={busy} onClick={() => void move(r, "REJECTED")}>
            Reject
          </Button>
        )}
        {(r.status === "REJECTED" || r.status === "OFFER_EXTENDED") && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void move(r, r.status === "REJECTED" ? r.stageReached : "TECHNICAL_INTERVIEW")}>
            Undo
          </Button>
        )}
      </>
    );
  };

  const shortlistedCount = filtered.filter(isShortlisted).length;

  return (
    <>
      <PageHeader
        title="Candidates"
        subtitle="Filter applicants, move them through the pipeline with one click, and export the shortlist."
        actions={
          <Button variant="navy" onClick={exportCsv}>
            <Download className="size-4" aria-hidden /> Export shortlisted ({shortlistedCount})
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-4 rounded-xl border border-line bg-card p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="c-drive" className="mb-1.5 block text-[13px] font-semibold text-ink">
            Drive
          </label>
          <select id="c-drive" className={selectCls} value={driveId} onChange={(e) => setDriveId(e.target.value)}>
            <option value="ALL">All drives</option>
            {drives.map((d) => (
              <option key={d.id} value={d.id}>
                {d.company} ({d.applicants})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="c-status" className="mb-1.5 block text-[13px] font-semibold text-ink">
            Status
          </label>
          <select id="c-status" className={selectCls} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
            <option value="ALL">Any status</option>
            <option value="SHORTLISTED">Shortlisted or further</option>
            {[...PIPELINE, "REJECTED" as const].map((s) => (
              <option key={s} value={s}>
                {BADGE_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="c-cgpa" className="mb-1.5 flex items-baseline justify-between text-[13px] font-semibold text-ink">
            Minimum CGPA <span className="font-mono text-xs text-muted">{minCgpa === 0 ? "any" : minCgpa.toFixed(1)}</span>
          </label>
          <input id="c-cgpa" type="range" min={0} max={9.5} step={0.5} value={minCgpa} onChange={(e) => setMinCgpa(Number(e.target.value))} className="mt-2 w-full" />
        </div>
        <div>
          <label htmlFor="c-skill" className="mb-1.5 block text-[13px] font-semibold text-ink">
            Name, roll number or skill
          </label>
          <input id="c-skill" className={inputCls} value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="For example, React" />
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <p aria-live="polite">
          <span className="font-mono font-bold text-ink">{filtered.length}</span> of {rows.length} applications
        </p>
        {filtersOn && (
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Users className="size-5" aria-hidden />} title="No candidates match" action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}>
          Lower the CGPA filter or choose another drive or status.
        </EmptyState>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block">
            <table className="w-full table-fixed text-left text-sm">
              <colgroup>
                <col className="w-[22%]" />
                <col className="w-[8%]" />
                <col className="w-[17%]" />
                <col className="w-[19%]" />
                <col className="w-[14%]" />
                <col className="w-[20%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-line bg-surface text-xs text-muted">
                  <th className="px-3 py-3 font-semibold">Candidate</th>
                  <th className="px-3 py-3 text-right font-semibold">CGPA</th>
                  <th className="px-3 py-3 font-semibold">Skills</th>
                  <th className="px-3 py-3 font-semibold">Drive</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-line last:border-0 hover:bg-surface/60">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={r.student.name} size={32} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{r.student.name}</p>
                          <p className="truncate font-mono text-xs text-muted">
                            {r.student.rollNo}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className={cx("font-mono font-bold tabular-nums", r.student.cgpa >= 8.5 ? "text-ok-700" : "text-ink")}>{r.student.cgpa.toFixed(2)}</span>
                      {r.student.backlogs > 0 && <p className="font-mono text-xs text-warn-700">{r.student.backlogs} backlog{r.student.backlogs > 1 ? "s" : ""}</p>}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {r.student.skills.slice(0, 2).map((sk) => (
                          <TechTag key={sk}>{sk}</TechTag>
                        ))}
                        {r.student.skills.length > 2 && <TechTag>+{r.student.skills.length - 2}</TechTag>}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="truncate font-semibold text-ink">{r.drive.company}</p>
                      <p className="truncate text-xs text-muted">{r.drive.title}</p>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">{actions(r)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <ul className="space-y-3 md:hidden">
            {filtered.map((r) => (
              <li key={r.id} className="rounded-xl border border-line bg-card p-4 shadow-card">
                <div className="flex items-start gap-3">
                  <Avatar name={r.student.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{r.student.name}</p>
                    <p className="truncate font-mono text-xs text-muted">
                      {r.student.rollNo} &middot; {r.student.branch} &middot; CGPA {r.student.cgpa.toFixed(2)}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-3 text-sm text-ink">
                  <span className="font-semibold">{r.drive.company}</span> <span className="text-muted">{r.drive.title}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {r.student.skills.slice(0, 4).map((sk) => (
                    <TechTag key={sk}>{sk}</TechTag>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">{actions(r)}</div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal
        open={exportData !== null}
        onClose={() => setExportData(null)}
        size="lg"
        title="Export shortlisted candidates"
        subtitle={exportData ? `${exportData.count} candidate${exportData.count === 1 ? "" : "s"} · ${exportData.fileName}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setExportData(null)}>
              Close
            </Button>
            <Button variant="secondary" onClick={() => void copyCsv()}>
              <Copy className="size-4" aria-hidden /> Copy CSV
            </Button>
            <Button onClick={downloadCsv}>
              <Download className="size-4" aria-hidden /> Download file
            </Button>
          </>
        }
      >
        <label htmlFor="csv-text" className="mb-1.5 block text-[13px] font-semibold text-ink">
          CSV contents
        </label>
        <textarea
          id="csv-text"
          ref={csvRef}
          readOnly
          rows={10}
          value={exportData?.csv ?? ""}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-lg border border-line-strong bg-surface p-3 font-mono text-xs leading-5 text-ink"
          wrap="off"
        />
      </Modal>
    </>
  );
}

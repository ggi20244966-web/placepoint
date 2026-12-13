import { useMemo, useState } from "react";
import { Briefcase, Plus, Users } from "lucide-react";
import { api } from "../../api";
import { Badge, Button, Card, EmptyState, ErrorNote, Monogram, PageHeader, Segmented, Skeleton, StatTile, TechTag } from "../../components/ui";
import { deadlineLabel, drivePay, formatDate, isOpen, typeLabel } from "../../lib/format";
import { setFocus } from "../../state/focus";
import { navigate } from "../../state/router";
import { useQuery } from "../../state/useQuery";
import { PostDriveModal } from "./PostDriveModal";

type View = "ALL" | "OPEN" | "CLOSED";

export function TpoDrives() {
  const q = useQuery(() => api.getDriveSummaries());
  const studentsQ = useQuery(() => api.getStudents());
  const [view, setView] = useState<View>("ALL");
  const [posting, setPosting] = useState(false);

  const drives = q.data;
  const shown = useMemo(
    () => (drives ?? []).filter((d) => (view === "ALL" ? true : view === "OPEN" ? isOpen(d) : !isOpen(d))),
    [drives, view],
  );

  const error = q.error ?? studentsQ.error;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!drives) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const open = drives.filter((d) => isOpen(d));
  const totalApplicants = drives.reduce((n, d) => n + d.applicants, 0);
  const totalOffers = drives.reduce((n, d) => n + d.offers, 0);

  return (
    <>
      <PageHeader
        title="Drives"
        subtitle="Publish a drive and it reaches every student who meets its criteria."
        actions={
          <Button onClick={() => setPosting(true)}>
            <Plus className="size-4" aria-hidden /> Post new drive
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Open drives" value={open.length} note={`${drives.length} in total`} />
        <StatTile label="Applications" value={totalApplicants} />
        <StatTile label="Offers" value={totalOffers} />
      </div>

      <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-base font-bold text-ink">All drives</h2>
        <Segmented<View>
          label="Filter drives"
          value={view}
          onChange={setView}
          options={[
            { value: "ALL", label: "All" },
            { value: "OPEN", label: "Open" },
            { value: "CLOSED", label: "Closed" },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={<Briefcase className="size-5" aria-hidden />} title="No drives in this view" action={<Button onClick={() => setPosting(true)}>Post a drive</Button>}>
          Post a drive to see it here.
        </EmptyState>
      ) : (
        <>
          {/* Table on wide screens */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface text-xs text-muted">
                    <th className="px-4 py-3 font-semibold">Drive</th>
                    <th className="px-4 py-3 font-semibold">Pay</th>
                    <th className="px-4 py-3 font-semibold">Criteria</th>
                    <th className="px-4 py-3 font-semibold">Deadline</th>
                    <th className="px-4 py-3 text-right font-semibold">Applied</th>
                    <th className="px-4 py-3 text-right font-semibold">Offers</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((d) => {
                    const live = isOpen(d);
                    return (
                      <tr key={d.id} className="border-b border-line last:border-0 hover:bg-surface/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Monogram name={d.company} size={36} />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{d.company}</p>
                              <p className="truncate text-xs text-muted">
                                {d.title} &middot; {typeLabel(d.type)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[13px] font-bold text-ink">{drivePay(d)}</td>
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs text-ink">
                            CGPA {d.minCgpa.toFixed(1)}+ &middot; {d.maxBacklogs} backlog{d.maxBacklogs === 1 ? "" : "s"}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">{d.eligibleBranches.join(", ")}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={live ? "ok" : "neutral"}>{deadlineLabel(d.deadline)}</Badge>
                          <p className="mt-0.5 font-mono text-xs text-muted">{formatDate(d.deadline)}</p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-ink">{d.applicants}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-ink">{d.offers}</td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setFocus("candidates", d.id);
                              navigate("t-candidates");
                            }}
                          >
                            <Users className="size-3.5" aria-hidden /> Candidates
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Cards on phones */}
          <ul className="space-y-3 md:hidden">
            {shown.map((d) => (
              <li key={d.id} className="rounded-xl border border-line bg-card p-4 shadow-card">
                <div className="flex items-start gap-3">
                  <Monogram name={d.company} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-ink">{d.company}</p>
                    <p className="truncate text-[13px] text-muted">{d.title}</p>
                  </div>
                  <Badge tone={isOpen(d) ? "ok" : "neutral"}>{deadlineLabel(d.deadline)}</Badge>
                </div>
                <p className="mt-3 font-mono text-base font-bold text-ink">{drivePay(d)}</p>
                <p className="mt-1 font-mono text-xs text-muted">
                  CGPA {d.minCgpa.toFixed(1)}+ &middot; {d.eligibleBranches.join(", ")}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {d.techStack.slice(0, 4).map((t) => (
                    <TechTag key={t}>{t}</TechTag>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <p className="font-mono text-xs text-muted">
                    <span className="font-bold text-ink">{d.applicants}</span> applied &middot; <span className="font-bold text-ink">{d.offers}</span> offers
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setFocus("candidates", d.id);
                      navigate("t-candidates");
                    }}
                  >
                    Candidates
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <PostDriveModal open={posting} onClose={() => setPosting(false)} />
    </>
  );
}

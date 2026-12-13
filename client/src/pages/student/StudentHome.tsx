import { ArrowRight, CalendarClock, CheckCircle2, Circle } from "lucide-react";
import { api } from "../../api";
import { Pipeline } from "../../components/Pipeline";
import { Badge, Button, Card, ErrorNote, Monogram, PageHeader, ProgressBar, Skeleton, StatTile, StatusBadge } from "../../components/ui";
import { checkEligibility } from "../../lib/eligibility";
import { deadlineLabel, drivePay, greeting, isOpen, timeAgo } from "../../lib/format";
import { completenessItems, completenessPercent } from "../../lib/profile";
import { setFocus } from "../../state/focus";
import { navigate } from "../../state/router";
import { useQuery } from "../../state/useQuery";

export function StudentHome() {
  const profileQ = useQuery(() => api.getProfile());
  const drivesQ = useQuery(() => api.getDrives());
  const appsQ = useQuery(() => api.getMyApplications());

  const error = profileQ.error ?? drivesQ.error ?? appsQ.error;
  const profile = profileQ.data;
  const drives = drivesQ.data;
  const apps = appsQ.data;

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!profile || !drives || !apps) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const appliedIds = new Set(apps.map((a) => a.driveId));
  const open = drives.filter((d) => isOpen(d));
  const eligibleOpen = open.filter((d) => checkEligibility(profile, d).eligible && !appliedIds.has(d.id));
  const pct = completenessPercent(profile);
  const missing = completenessItems(profile).filter((i) => !i.done);
  const offers = apps.filter((a) => a.status === "OFFER_EXTENDED");
  const inProgress = apps.filter((a) => a.status !== "REJECTED" && a.status !== "OFFER_EXTENDED");
  const closingSoon = [...eligibleOpen].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3);
  const recent = apps.slice(0, 3);
  const firstName = profile.name.split(" ")[0];

  const openDrive = (id: string) => {
    setFocus("drive", id);
    navigate("s-drives");
  };

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        subtitle={`${profile.branch} · Roll no. ${profile.rollNo} · CGPA ${profile.cgpa.toFixed(2)}`}
        actions={
          <Button onClick={() => navigate("s-drives")}>
            Browse drives <ArrowRight className="size-4" aria-hidden />
          </Button>
        }
      />

      {offers.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-ok/30 bg-ok-50 px-4 py-3 text-sm text-ok-700">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          <span className="font-semibold">
            You have {offers.length} offer{offers.length > 1 ? "s" : ""}:
          </span>
          <span>{offers.map((o) => `${o.drive.company} (${drivePay(o.drive)})`).join(", ")}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Eligible drives open" value={eligibleOpen.length} note={`of ${open.length} open`} />
        <StatTile label="Applications" value={apps.length} note={`${inProgress.length} in progress`} />
        <StatTile label="Offers" value={offers.length} note={offers.length ? "congratulations" : "none yet"} />
        <StatTile label="Profile complete" value={`${pct}%`} note={missing.length ? `${missing.length} item${missing.length > 1 ? "s" : ""} left` : "all done"} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card className="p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-ink">Recent applications</h2>
              <Button variant="ghost" size="sm" onClick={() => navigate("s-applications")}>
                View all
              </Button>
            </div>
            {recent.length === 0 ? (
              <p className="text-sm text-muted">You have not applied anywhere yet. Open the drive feed to see where you are eligible.</p>
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((a) => (
                  <li key={a.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="mb-3 flex items-center gap-3">
                      <Monogram name={a.drive.company} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{a.drive.company}</p>
                        <p className="truncate text-xs text-muted">
                          {a.drive.title} &middot; updated {timeAgo(a.updatedAt)}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                    <Pipeline status={a.status} reached={a.stageReached} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-ink">Profile completeness</h2>
            <p className="mb-3 mt-1 font-mono text-2xl font-bold text-ink">{pct}%</p>
            <ProgressBar value={pct} label="Profile completeness" tone={pct === 100 ? "ok" : "brand"} />
            {missing.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {missing.slice(0, 3).map((m) => (
                  <li key={m.key} className="flex items-center gap-2 text-sm text-muted">
                    <Circle className="size-3.5 shrink-0 text-faint" aria-hidden /> {m.hint}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-ok-700">Your profile is complete.</p>
            )}
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate("s-profile")}>
              {missing.length ? "Complete profile" : "View profile"}
            </Button>
          </Card>

          <Card className="p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-ink">Closing soon for you</h2>
            {closingSoon.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No open drives are waiting for your application.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {closingSoon.map((d) => (
                  <li key={d.id} className="py-3 first:pt-0 last:pb-0">
                    <button type="button" onClick={() => openDrive(d.id)} className="flex w-full items-center gap-3 text-left">
                      <Monogram name={d.company} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{d.company}</span>
                        <span className="block truncate font-mono text-xs text-muted">{drivePay(d)}</span>
                      </span>
                      <Badge tone="warn" dot={false}>
                        <CalendarClock className="size-3" aria-hidden /> {deadlineLabel(d.deadline)}
                      </Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

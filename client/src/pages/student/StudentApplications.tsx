import { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import { api } from "../../api";
import { Pipeline } from "../../components/Pipeline";
import { Button, EmptyState, ErrorNote, Monogram, PageHeader, Segmented, Skeleton, StatusBadge, cx } from "../../components/ui";
import { drivePay, formatDate, timeAgo, typeLabel } from "../../lib/format";
import { takeFocus } from "../../state/focus";
import { navigate } from "../../state/router";
import { useQuery } from "../../state/useQuery";
import type { ApplicationStatus } from "../../types";

type Filter = "ALL" | "ACTIVE" | "OFFERS" | "CLOSED";

const MATCH: Record<Filter, (s: ApplicationStatus) => boolean> = {
  ALL: () => true,
  ACTIVE: (s) => s !== "REJECTED" && s !== "OFFER_EXTENDED",
  OFFERS: (s) => s === "OFFER_EXTENDED",
  CLOSED: (s) => s === "REJECTED",
};

export function StudentApplications() {
  const q = useQuery(() => api.getMyApplications());
  const [filter, setFilter] = useState<Filter>("ALL");
  const [highlight, setHighlight] = useState<string | null>(null);

  useEffect(() => {
    const id = takeFocus("drive");
    if (!id) return;
    setHighlight(id);
    const t = setTimeout(() => setHighlight(null), 2500);
    return () => clearTimeout(t);
  }, []);

  if (q.error) return <ErrorNote>{q.error}</ErrorNote>;
  if (!q.data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
    );
  }

  const apps = q.data;
  const shown = apps.filter((a) => MATCH[filter](a.status));
  const count = (f: Filter) => apps.filter((a) => MATCH[f](a.status)).length;

  return (
    <>
      <PageHeader
        title="My applications"
        subtitle="Applied, Online Assessment, Technical Interview, Offer Extended. The placement cell moves your application forward and this page updates."
        actions={
          <Segmented<Filter>
            label="Filter applications"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "ALL", label: `All ${count("ALL")}` },
              { value: "ACTIVE", label: `Active ${count("ACTIVE")}` },
              { value: "OFFERS", label: `Offers ${count("OFFERS")}` },
              { value: "CLOSED", label: `Closed ${count("CLOSED")}` },
            ]}
          />
        }
      />

      {apps.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-5" aria-hidden />}
          title="No applications yet"
          action={<Button onClick={() => navigate("s-drives")}>Browse drives</Button>}
        >
          Apply to a drive you are eligible for and its progress will appear here.
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-5" aria-hidden />} title="Nothing in this view">
          Try another filter.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {shown.map((a) => (
            <li
              key={a.id}
              className={cx(
                "rounded-xl border bg-card p-4 shadow-card transition-colors duration-500 sm:p-5",
                highlight === a.driveId ? "border-brand ring-4 ring-brand-100" : "border-line",
              )}
            >
              <div className="flex flex-wrap items-start gap-3">
                <Monogram name={a.drive.company} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-base font-bold text-ink">{a.drive.company}</h2>
                  <p className="truncate text-sm text-muted">{a.drive.title}</p>
                  <p className="mt-1 font-mono text-xs text-muted">
                    {typeLabel(a.drive.type)} &middot; {drivePay(a.drive)} &middot; applied {formatDate(a.appliedAt)} &middot; updated {timeAgo(a.updatedAt)}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <div className="mt-5">
                <Pipeline status={a.status} reached={a.stageReached} />
              </div>
              {a.status === "OFFER_EXTENDED" && (
                <p className="mt-4 rounded-lg bg-ok-50 px-3 py-2 text-sm text-ok-700">
                  Offer extended. The placement cell will share the joining formalities with you.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

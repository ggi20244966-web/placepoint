import { api } from "../../api";
import { ChartCard } from "../../components/ChartCard";
import { CHART } from "../../components/chartTheme";
import { BranchChart, PackageChart } from "../../components/charts";
import { FunnelBars } from "../../components/FunnelBars";
import { Button, ErrorNote, PageHeader, Skeleton, StatTile } from "../../components/ui";
import { formatLpa } from "../../lib/format";
import { navigate } from "../../state/router";
import { useQuery } from "../../state/useQuery";

export function TpoOverview() {
  const statsQ = useQuery(() => api.getStats());
  const anQ = useQuery(() => api.getAnalytics());

  const error = statsQ.error ?? anQ.error;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  const s = statsQ.data;
  const a = anQ.data;
  if (!s || !a) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const branchData = a.branches.map((b) => ({ branch: b.branch, placed: b.placed, unplaced: b.total - b.placed, total: b.total }));
  const top = a.funnel[0]?.count ?? 0;
  const last = a.funnel[a.funnel.length - 1]?.count ?? 0;

  return (
    <>
      <PageHeader
        title="Placement analytics"
        subtitle="Live numbers for the current season. Every figure updates when you post a drive or move a candidate."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate("t-candidates")}>
              Review candidates
            </Button>
            <Button onClick={() => navigate("t-drives")}>Post a drive</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Placement rate" value={`${s.placementRate}%`} note={`${s.placedStudents} of ${s.totalStudents} students`} />
        <StatTile label="Highest CTC" value={formatLpa(s.highestCtcLpa)} note="full-time offers" />
        <StatTile label="Drives" value={s.totalDrives} note={`${s.openDrives} open, ${s.activeInternships} internships`} />
        <StatTile label="Offers extended" value={s.offers} note={`${s.totalApplications} applications`} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="Placement by branch"
          subtitle="Students with at least one full-time offer"
          legend={[
            { label: "Placed", color: CHART.primary },
            { label: "Not placed yet", color: CHART.rest },
          ]}
          table={{
            head: ["Branch", "Students", "Placed", "Rate"],
            rows: branchData.map((b) => [b.branch, b.total, b.placed, `${Math.round((b.placed / Math.max(1, b.total)) * 100)}%`]),
          }}
        >
          <BranchChart data={branchData} />
        </ChartCard>

        <ChartCard
          title="Package distribution"
          subtitle="Placed students by best full-time package, in LPA"
          table={{ head: ["Package (LPA)", "Students"], rows: a.packageBins.map((b) => [b.label, b.count]) }}
        >
          <PackageChart data={a.packageBins} />
        </ChartCard>
      </div>

      <div className="mt-5">
        <ChartCard
          title="Application conversion funnel"
          subtitle={`${top ? Math.round((last / top) * 100) : 0}% of applications reach an offer. Each bar counts applications that reached that stage.`}
          table={{
            head: ["Stage", "Applications", "Of applied"],
            rows: a.funnel.map((f) => [f.label, f.count, `${top ? Math.round((f.count / top) * 100) : 0}%`]),
          }}
        >
          <FunnelBars data={a.funnel} />
        </ChartCard>
      </div>
    </>
  );
}

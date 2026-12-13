import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { api } from "../../api";
import { DriveCard, DriveDetail } from "../../components/DriveCard";
import { Button, EmptyState, ErrorNote, PageHeader, Segmented, Skeleton, inputCls, selectCls } from "../../components/ui";
import { checkEligibility } from "../../lib/eligibility";
import { annualLpa } from "../../lib/format";
import { setFocus, takeFocus } from "../../state/focus";
import { navigate } from "../../state/router";
import { useToast } from "../../state/toast";
import { errorMessage, useQuery } from "../../state/useQuery";
import type { Drive, DriveType } from "../../types";

type TypeFilter = "ALL" | DriveType;

export function StudentDrives() {
  const toast = useToast();
  const profileQ = useQuery(() => api.getProfile());
  const drivesQ = useQuery(() => api.getDrives());
  const appsQ = useQuery(() => api.getMyApplications());

  const [search, setSearch] = useState("");
  const [type, setType] = useState<TypeFilter>("ALL");
  const [maxCutoff, setMaxCutoff] = useState(10);
  const [minPay, setMinPay] = useState(0);
  const [tech, setTech] = useState("ALL");
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(() => takeFocus("drive"));
  const [busyId, setBusyId] = useState<string | null>(null);

  // A card elsewhere can ask this screen to open a drive.
  useEffect(() => {
    const id = takeFocus("drive");
    if (id) setOpenId(id);
  }, []);

  const profile = profileQ.data;
  const drives = drivesQ.data;
  const apps = appsQ.data;

  const techOptions = useMemo(() => {
    const all = new Set<string>();
    (drives ?? []).forEach((d) => d.techStack.forEach((t) => all.add(t)));
    return [...all].sort((a, b) => a.localeCompare(b));
  }, [drives]);

  const appByDrive = useMemo(() => new Map((apps ?? []).map((a) => [a.driveId, a])), [apps]);

  const filtered = useMemo(() => {
    if (!drives || !profile) return [];
    const q = search.trim().toLowerCase();
    return drives
      .filter((d) => {
        if (type !== "ALL" && d.type !== type) return false;
        if (d.minCgpa > maxCutoff) return false;
        if (annualLpa(d) < minPay) return false;
        if (tech !== "ALL" && !d.techStack.includes(tech)) return false;
        if (q && !`${d.company} ${d.title} ${d.techStack.join(" ")} ${d.location}`.toLowerCase().includes(q)) return false;
        if (eligibleOnly && !checkEligibility(profile, d).eligible) return false;
        return true;
      })
      .sort((a, b) => {
        // Eligible drives you have not applied to come first, then everything else by posting date.
        const rank = (d: Drive) => (appByDrive.has(d.id) ? 1 : checkEligibility(profile, d).eligible ? 0 : 2);
        return rank(a) - rank(b) || b.postedAt.localeCompare(a.postedAt);
      });
  }, [drives, profile, search, type, maxCutoff, minPay, tech, eligibleOnly, appByDrive]);

  const error = profileQ.error ?? drivesQ.error ?? appsQ.error;
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!profile || !drives || !apps) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      </div>
    );
  }

  const filtersOn = search !== "" || type !== "ALL" || maxCutoff !== 10 || minPay !== 0 || tech !== "ALL" || eligibleOnly;
  const clear = () => {
    setSearch("");
    setType("ALL");
    setMaxCutoff(10);
    setMinPay(0);
    setTech("ALL");
    setEligibleOnly(false);
  };

  const apply = async (d: Drive) => {
    setBusyId(d.id);
    try {
      await api.apply(d.id);
      toast.success(`Applied to ${d.company}. Track it under My applications.`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const open = drives.find((d) => d.id === openId) ?? null;

  return (
    <>
      <PageHeader
        title="Drives and internships"
        subtitle="Each drive is checked against your CGPA, backlogs and branch. Drives you cannot apply to say why."
      />

      <div className="mb-5 rounded-xl border border-line bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[14rem] flex-1">
            <label htmlFor="drive-search" className="sr-only">
              Search drives
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
            <input
              id="drive-search"
              type="search"
              className={inputCls + " pl-9"}
              placeholder="Search company, role, skill or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Segmented<TypeFilter>
            label="Role type"
            value={type}
            onChange={setType}
            options={[
              { value: "ALL", label: "All" },
              { value: "FULL_TIME", label: "Full-time" },
              { value: "INTERNSHIP", label: "Internship" },
            ]}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
          <div>
            <label htmlFor="f-cutoff" className="mb-1.5 flex items-baseline justify-between text-[13px] font-semibold text-ink">
              CGPA cutoff up to <span className="font-mono text-xs text-muted">{maxCutoff.toFixed(1)}</span>
            </label>
            <input id="f-cutoff" type="range" min={6} max={10} step={0.5} value={maxCutoff} onChange={(e) => setMaxCutoff(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label htmlFor="f-pay" className="mb-1.5 flex items-baseline justify-between text-[13px] font-semibold text-ink">
              Package at least <span className="font-mono text-xs text-muted">{minPay === 0 ? "any" : `${minPay} LPA`}</span>
            </label>
            <input id="f-pay" type="range" min={0} max={16} step={1} value={minPay} onChange={(e) => setMinPay(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label htmlFor="f-tech" className="mb-1.5 block text-[13px] font-semibold text-ink">
              Tech stack
            </label>
            <select id="f-tech" className={selectCls} value={tech} onChange={(e) => setTech(e.target.value)}>
              <option value="ALL">Any</option>
              {techOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <label htmlFor="f-eligible" className="flex items-end gap-2 pb-2 text-sm font-semibold text-ink">
            <input id="f-eligible" type="checkbox" checked={eligibleOnly} onChange={(e) => setEligibleOnly(e.target.checked)} className="size-4" />
            Eligible only
          </label>
        </div>
        <p className="mt-3 text-xs text-muted">Internship stipends are compared with packages as yearly amounts.</p>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <p aria-live="polite">
          <span className="font-mono font-bold text-ink">{filtered.length}</span> of {drives.length} drives
        </p>
        {filtersOn && (
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<SlidersHorizontal className="size-5" aria-hidden />}
          title="No drives match these filters"
          action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
        >
          Loosen the CGPA cutoff or package, or choose a different tech stack.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => (
            <DriveCard
              key={d.id}
              drive={d}
              profile={profile}
              application={appByDrive.get(d.id)}
              busy={busyId === d.id}
              onOpen={(x) => setOpenId(x.id)}
              onApply={(x) => void apply(x)}
              onTrack={() => {
                setFocus("drive", d.id);
                navigate("s-applications");
              }}
            />
          ))}
        </div>
      )}

      <DriveDetail
        drive={open}
        profile={profile}
        application={open ? appByDrive.get(open.id) : undefined}
        busy={busyId === open?.id}
        onClose={() => setOpenId(null)}
        onApply={(x) => void apply(x)}
      />
    </>
  );
}

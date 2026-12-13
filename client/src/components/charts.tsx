import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART, type BinDatum, type BranchDatum } from "./chartTheme";

interface TipProps {
  active?: boolean;
  label?: string | number;
  payload?: { name?: string; value?: number | string; color?: string; dataKey?: string | number }[];
  footer?: (label: string) => string | null;
}

function Tip({ active, payload, label, footer }: TipProps) {
  if (!active || !payload?.length) return null;
  const extra = footer?.(String(label));
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-semibold text-ink">{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-muted">
          <span aria-hidden className="h-0.5 w-3 rounded" style={{ background: p.color }} />
          <span className="font-mono text-sm font-bold text-ink">{p.value}</span>
          <span>{p.name}</span>
        </p>
      ))}
      {extra && <p className="mt-1 text-muted">{extra}</p>}
    </div>
  );
}

const axisTick = { fill: CHART.text, fontSize: 12 };

/** Placed versus still-seeking students for each branch. */
export function BranchChart({ data }: { data: BranchDatum[] }) {
  const totals = new Map(data.map((d) => [d.branch, d.total]));
  return (
    <div className="h-[260px] w-full" role="img" aria-label="Stacked column chart of placed and unplaced students by branch">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="branch" tickLine={false} axisLine={{ stroke: CHART.axis }} tick={axisTick} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
          <Tooltip
            cursor={{ fill: "rgba(79,70,229,0.06)" }}
            content={<Tip footer={(l) => `${totals.get(l) ?? 0} students in total`} />}
          />
          <Bar dataKey="placed" name="Placed" stackId="s" fill={CHART.primary} stroke={CHART.surface} strokeWidth={2} maxBarSize={24} />
          <Bar
            dataKey="unplaced"
            name="Not placed yet"
            stackId="s"
            fill={CHART.rest}
            stroke={CHART.surface}
            strokeWidth={2}
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** How many placed students fall in each package band (each student counted once, at their best offer). */
export function PackageChart({ data }: { data: BinDatum[] }) {
  return (
    <div className="h-[260px] w-full" role="img" aria-label="Column chart of students by package band in lakhs per annum">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: CHART.axis }} tick={axisTick} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
          <Tooltip cursor={{ fill: "rgba(79,70,229,0.06)" }} content={<Tip footer={(l) => `${l} LPA`} />} />
          <Bar dataKey="count" name="Students" fill={CHART.primary} maxBarSize={32} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="count" position="top" fill={CHART.ink} fontSize={12} fontWeight={700} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

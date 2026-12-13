import { CHART } from "./chartTheme";

export interface FunnelDatum {
  label: string;
  count: number;
}

/** Application funnel drawn as ordered bars. One hue, light to dark, so the order itself carries the meaning. */
export function FunnelBars({ data }: { data: FunnelDatum[] }) {
  const top = Math.max(1, data[0]?.count ?? 1);

  return (
    <ul className="space-y-4" aria-label="Application conversion funnel">
      {data.map((d, i) => {
        const pct = Math.round((d.count / top) * 100);
        const prev = i > 0 ? data[i - 1].count : 0;
        const step = i > 0 && prev > 0 ? Math.round((d.count / prev) * 100) : null;
        const width = d.count === 0 ? 0 : Math.max(pct, 3);
        return (
          <li
            key={d.label}
            tabIndex={0}
            className="group relative rounded-md outline-offset-4"
            aria-label={`${d.label}: ${d.count} applications, ${pct}% of all applications${step !== null ? `, ${step}% of the previous stage` : ""}`}
          >
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-ink">{d.label}</span>
              <span className="font-mono text-xs text-muted">{pct}% of applied</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-5 min-w-0 flex-1">
                <div
                  className="h-5 rounded-r-[4px] transition-[width] duration-500"
                  style={{ width: `${width}%`, background: CHART.funnel[Math.min(i, CHART.funnel.length - 1)] }}
                />
              </div>
              <span className="w-10 text-right font-mono text-sm font-bold text-ink">{d.count}</span>
            </div>
            <div
              role="tooltip"
              className="pointer-events-none absolute left-0 top-full z-10 mt-1 hidden rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-pop group-hover:block group-focus-visible:block"
            >
              <p className="font-semibold text-ink">{d.label}</p>
              <p className="text-muted">
                <span className="font-mono text-sm font-bold text-ink">{d.count}</span> applications
                {step !== null && (
                  <>
                    {" "}
                    &middot; <span className="font-mono font-bold text-ink">{step}%</span> of the previous stage
                  </>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

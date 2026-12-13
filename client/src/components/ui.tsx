import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { X } from "lucide-react";
import type { ApplicationStatus } from "../types";
import { BADGE_LABEL } from "../types";

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------- Buttons ---------- */

type Variant = "primary" | "navy" | "secondary" | "ghost" | "danger" | "success";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";
const SIZE = {
  sm: "h-8 rounded-md px-3 text-[13px]",
  md: "h-10 rounded-lg px-4 text-sm",
  lg: "h-12 rounded-lg px-5 text-[15px]",
};
const VARIANT: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-700",
  navy: "bg-navy text-white hover:bg-navy-soft",
  secondary: "border border-line-strong bg-card text-ink hover:bg-surface",
  ghost: "text-muted hover:bg-chip hover:text-ink",
  danger: "border border-danger/30 bg-card text-danger-700 hover:bg-danger-50",
  success: "bg-ok-700 text-white hover:bg-[#065f46]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE }) {
  return <button type="button" className={cx(BASE, SIZE[size], VARIANT[variant], className)} {...props} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

/* ---------- Badges and tags ---------- */

export type Tone = "neutral" | "brand" | "ok" | "warn" | "danger";

const TONE: Record<Tone, string> = {
  neutral: "bg-chip text-muted",
  brand: "bg-brand-50 text-brand-700",
  ok: "bg-ok-50 text-ok-700",
  warn: "bg-warn-50 text-warn-700",
  danger: "bg-danger-50 text-danger-700",
};
const DOT: Record<Tone, string> = {
  neutral: "bg-faint",
  brand: "bg-brand",
  ok: "bg-ok",
  warn: "bg-warn",
  danger: "bg-danger",
};

export function Badge({
  tone = "neutral",
  dot = true,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold leading-5",
        TONE[tone],
        className,
      )}
    >
      {dot && <span aria-hidden className={cx("size-1.5 rounded-full", DOT[tone])} />}
      {children}
    </span>
  );
}

export const STATUS_TONE: Record<ApplicationStatus, Tone> = {
  APPLIED: "neutral",
  ONLINE_ASSESSMENT: "brand",
  TECHNICAL_INTERVIEW: "warn",
  OFFER_EXTENDED: "ok",
  REJECTED: "danger",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{BADGE_LABEL[status]}</Badge>;
}

export function TechTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded bg-chip px-1.5 py-0.5 font-mono text-[11.5px] font-medium text-muted">
      {children}
    </span>
  );
}

/* ---------- Surfaces ---------- */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx("rounded-xl border border-line bg-card shadow-card", className)}>{children}</section>;
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-[1.75rem]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  note,
  className,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("rounded-xl border border-line bg-card p-4 shadow-card", className)}>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-1 font-display text-[1.75rem] font-bold leading-9 text-ink">{value}</p>
      {note && <p className="mt-1 font-mono text-xs text-faint">{note}</p>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded-lg bg-line", className)} />;
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong bg-card px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-11 place-items-center rounded-full bg-chip text-muted">{icon}</div>}
      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-lg border border-danger/30 bg-danger-50 px-4 py-3 text-sm text-danger-700">
      {children}
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  tone = "brand",
}: {
  value: number;
  label: string;
  tone?: "brand" | "ok";
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cx("h-2 w-full overflow-hidden rounded-full", tone === "ok" ? "bg-ok-50" : "bg-brand-100")}
    >
      <div
        className={cx("h-full rounded-full transition-[width] duration-500", tone === "ok" ? "bg-ok" : "bg-brand")}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

/* ---------- Company monogram (no logos, so nothing here implies an endorsement) ---------- */

const MONO_PALETTE = [
  ["#E6EAFF", "#3730A3"],
  ["#DDF5EA", "#047857"],
  ["#FFEFD6", "#92400E"],
  ["#FFE3EA", "#BE123C"],
  ["#DDEFF8", "#0B5E86"],
  ["#E9ECF2", "#334155"],
];

export function Monogram({ name, size = 44 }: { name: string; size?: number }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = MONO_PALETTE[h % MONO_PALETTE.length];
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-lg font-display font-extrabold"
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.36 }}
    >
      {letters}
    </span>
  );
}

export function Avatar({ name, size = 36, tone = "navy" }: { name: string; size?: number; tone?: "navy" | "brand" }) {
  const parts = name.replace(/^(dr|er|mr|ms|mrs)\.?\s+/i, "").split(/\s+/).filter(Boolean);
  const letters = (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase();
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center rounded-full font-display font-bold text-white",
        tone === "navy" ? "bg-navy-soft" : "bg-brand",
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {letters}
    </span>
  );
}

/* ---------- Form pieces ---------- */

export const inputCls =
  "h-10 w-full rounded-lg border border-line-strong bg-card px-3 text-sm text-ink placeholder:text-faint focus:border-brand focus:outline-2 focus:outline-brand/30 disabled:bg-surface disabled:text-muted";

export const selectCls = inputCls + " pr-8";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-danger-700">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-chip p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "h-8 rounded-md px-3 text-[13px] font-semibold transition-colors",
            o.value === value ? "bg-card text-ink shadow-card" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Modal ---------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-navy/60" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-card shadow-pop outline-none sm:rounded-2xl",
          size === "lg" ? "sm:max-w-3xl" : "sm:max-w-xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-1.5 rounded-lg p-1.5 text-muted hover:bg-chip hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

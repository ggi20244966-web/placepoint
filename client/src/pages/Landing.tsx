import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, BarChart3, CalendarClock, ClipboardList, GraduationCap, Lock, ShieldCheck, Users } from "lucide-react";
import { api } from "../api";
import { DEMO_PASSWORD, DEMO_STUDENT_EMAIL, DEMO_TPO_EMAIL, COLLEGE } from "../data/seed";
import { BrandMark } from "../components/Shell";
import { Button, ErrorNote, Field, Monogram, Spinner, TechTag, cx, inputCls } from "../components/ui";
import { annualLpa, deadlineLabel, drivePay, formatLpa, isOpen } from "../lib/format";
import { useAuth } from "../state/auth";
import { useToast } from "../state/toast";
import { errorMessage, useQuery } from "../state/useQuery";
import type { Role } from "../types";

function RoleCard({
  title,
  who,
  detail,
  icon,
  dark,
  busy,
  disabled,
  onClick,
}: {
  title: string;
  who: string;
  detail: string;
  icon: ReactNode;
  dark?: boolean;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "group flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all duration-150 disabled:opacity-60 sm:p-5",
        dark
          ? "border-navy bg-navy text-white hover:bg-navy-soft"
          : "border-line-strong bg-card text-ink hover:border-brand hover:shadow-pop",
      )}
    >
      <span className={cx("grid size-12 shrink-0 place-items-center rounded-xl", dark ? "bg-white/10 text-white" : "bg-brand-50 text-brand")}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base font-bold">{title}</span>
        <span className={cx("block truncate text-sm", dark ? "text-slate-300" : "text-muted")}>{who}</span>
        <span className={cx("block truncate font-mono text-xs", dark ? "text-slate-400" : "text-faint")}>{detail}</span>
      </span>
      {busy ? <Spinner /> : <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />}
    </button>
  );
}

export function Landing() {
  const { demoLogin, login } = useAuth();
  const toast = useToast();
  const statsQ = useQuery(() => api.getStats());
  const drivesQ = useQuery(() => api.getDrives());

  const [busy, setBusy] = useState<Role | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);

  const enter = async (role: Role) => {
    setBusy(role);
    try {
      await demoLogin(role);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy(null);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSigning(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorMessage(err));
      setSigning(false);
    }
  };

  const s = statsQ.data;
  const stats = [
    { label: "Total drives", value: s ? String(s.totalDrives) : "–", note: s ? `${s.openDrives} open now` : " " },
    { label: "Placement rate", value: s ? `${s.placementRate}%` : "–", note: s ? `${s.placedStudents} of ${s.totalStudents} students` : " " },
    { label: "Highest CTC", value: s ? formatLpa(s.highestCtcLpa) : "–", note: s ? `${s.offers} offers so far` : " " },
    { label: "Active internships", value: s ? String(s.activeInternships) : "–", note: s ? "accepting applications" : " " },
  ];

  const featured = (drivesQ.data ?? [])
    .filter((d) => isOpen(d))
    .sort((a, b) => annualLpa(b) - annualLpa(a))
    .slice(0, 4);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-card">
        <div className="gutter">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4">
            <BrandMark />
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-chip"
              aria-expanded={showForm}
              aria-controls="signin-panel"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      <section className="gutter pb-10 pt-8 sm:pt-12">
        <div className="mx-auto grid grid-cols-1 w-full max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <div className="min-w-0">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-700">
              Placement season {COLLEGE.season} &middot; {COLLEGE.short}
            </p>
            <h1 className="mt-3 max-w-xl font-display text-[2rem] font-extrabold leading-[1.1] text-ink sm:text-5xl">
              Every campus drive, checked against your profile before you apply.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted">
              PlacePoint tells each student which drives they qualify for, follows every application through the hiring pipeline, and gives the
              placement cell one place to post drives, shortlist candidates and read the numbers.
            </p>

            <div className="mt-7 grid max-w-xl grid-cols-1 gap-3">
              <RoleCard
                dark
                title="Enter as Student"
                who="Diruwo Oroge, B.Tech CSE"
                detail="CGPA 5.75 · 4 backlogs"
                icon={<GraduationCap className="size-6" aria-hidden />}
                busy={busy === "STUDENT"}
                disabled={busy !== null}
                onClick={() => void enter("STUDENT")}
              />
              <RoleCard
                title="Enter as TPO Admin"
                who="Ritu Sharma, Training and Placement Office"
                detail="Post drives · shortlist · export CSV"
                icon={<Users className="size-6" aria-hidden />}
                busy={busy === "TPO"}
                disabled={busy !== null}
                onClick={() => void enter("TPO")}
              />
            </div>

            <div id="signin-panel" className="mt-5 max-w-xl">
              {!showForm ? (
                <button type="button" onClick={() => setShowForm(true)} className="text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">
                  Or sign in with an email and password
                </button>
              ) : (
                <form onSubmit={(e) => void submit(e)} className="rounded-xl border border-line bg-card p-4 sm:p-5" noValidate>
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                    <Lock className="size-4 text-muted" aria-hidden /> Sign in
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Email" htmlFor="login-email">
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="username"
                        className={inputCls}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@ggi.edu.in"
                      />
                    </Field>
                    <Field label="Password" htmlFor="login-password">
                      <input
                        id="login-password"
                        type="password"
                        autoComplete="current-password"
                        className={inputCls}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </Field>
                  </div>
                  {error && (
                    <div className="mt-3">
                      <ErrorNote>{error}</ErrorNote>
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Button type="submit" disabled={signing || !email || !password}>
                      {signing ? <Spinner /> : null} Sign in
                    </Button>
                    <button
                      type="button"
                      className="text-[13px] font-semibold text-brand-700 hover:underline"
                      onClick={() => {
                        setEmail(DEMO_STUDENT_EMAIL);
                        setPassword("");
                      }}
                    >
                      Fill my email
                    </button>
                    <button
                      type="button"
                      className="text-[13px] font-semibold text-brand-700 hover:underline"
                      onClick={() => {
                        setEmail(DEMO_TPO_EMAIL);
                        setPassword(DEMO_PASSWORD);
                      }}
                    >
                      Use TPO demo login
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <aside className="hero-grid min-w-0 self-start overflow-hidden rounded-2xl bg-navy p-5 text-white sm:p-7" aria-label="Campus placement snapshot">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-bold text-slate-200">Campus snapshot</h2>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                <span aria-hidden className="size-2 rounded-full bg-ok" /> from live portal data
              </span>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6">
              {stats.map((st) => (
                <div key={st.label} className="min-w-0">
                  <dt className="text-[13px] text-slate-300">{st.label}</dt>
                  <dd className="mt-1 font-display text-3xl font-extrabold leading-9 sm:text-4xl sm:leading-10">{st.value}</dd>
                  <dd className="mt-1 font-mono text-xs text-slate-400">{st.note}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>

      <section className="gutter border-t border-line bg-card py-10">
        <div className="mx-auto w-full max-w-6xl">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">Open right now</h2>
            <p className="text-sm text-muted">Sign in to see which of these you are eligible for.</p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featured.length === 0
              ? [0, 1, 2, 3].map((i) => <li key={i} className="h-24 animate-pulse rounded-xl bg-line" aria-hidden />)
              : featured.map((d) => (
                  <li key={d.id} className="flex min-w-0 items-start gap-3 rounded-xl border border-line bg-surface p-4">
                    <Monogram name={d.company} size={40} />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-ink">{d.company}</p>
                      <p className="truncate text-[13px] text-muted">{d.title}</p>
                      <p className="mt-1.5 font-mono text-sm font-bold text-ink">{drivePay(d)}</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                        <CalendarClock className="size-3.5" aria-hidden /> {deadlineLabel(d.deadline)}
                      </p>
                    </div>
                  </li>
                ))}
          </ul>
        </div>
      </section>

      <section className="gutter py-12">
        <div className="mx-auto grid grid-cols-1 w-full max-w-6xl gap-8 md:grid-cols-3">
          {[
            {
              icon: <ShieldCheck className="size-5" aria-hidden />,
              title: "Eligibility engine",
              text: "CGPA, backlog and branch rules are checked for every drive. Students see exactly why they qualify or not, and invalid applications are blocked.",
            },
            {
              icon: <ClipboardList className="size-5" aria-hidden />,
              title: "Application tracker",
              text: "Applied, Online Assessment, Technical Interview, Offer Extended. Each student sees where every application stands.",
            },
            {
              icon: <BarChart3 className="size-5" aria-hidden />,
              title: "Placement cell tools",
              text: "Post a drive in a minute, filter applicants by CGPA and skills, move them forward with one click and export the shortlist.",
            },
          ].map((f) => (
            <div key={f.title} className="min-w-0">
              <span className="grid size-10 place-items-center rounded-lg bg-brand-50 text-brand">{f.icon}</span>
              <h3 className="mt-3 font-display text-base font-bold text-ink">{f.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="gutter border-t border-line bg-card py-8">
        <div className="mx-auto w-full max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-faint">Built with</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["React", "TypeScript", "Tailwind CSS", "Recharts", "Node.js", "Express", "PostgreSQL", "Prisma", "JWT", "bcrypt"].map((t) => (
              <TechTag key={t}>{t}</TechTag>
            ))}
          </div>
          <p className="mt-4 max-w-3xl text-xs leading-5 text-faint">
            {COLLEGE.name}, {COLLEGE.city}, affiliated to {COLLEGE.university}. Demo data is illustrative. Company names appear only as examples;
            packages, criteria and outcomes are not real offers.
          </p>
        </div>
      </footer>
    </div>
  );
}

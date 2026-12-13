import { useState, type ComponentType, type ReactNode } from "react";
import {
  BarChart3,
  Briefcase,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  User as UserIcon,
  Users,
  X,
} from "lucide-react";
import { api } from "../api";
import { COLLEGE } from "../data/seed";
import { useAuth } from "../state/auth";
import { useBackendMode } from "../state/backend";
import { navigate } from "../state/router";
import { useToast } from "../state/toast";
import { errorMessage } from "../state/useQuery";
import type { Role, User } from "../types";
import { Avatar, Badge, Segmented, cx } from "./ui";

interface NavItem {
  route: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { route: "s-home", label: "Dashboard", icon: LayoutDashboard },
  { route: "s-drives", label: "Drives and internships", icon: Briefcase },
  { route: "s-applications", label: "My applications", icon: ClipboardList },
  { route: "s-profile", label: "Profile and resume", icon: UserIcon },
];

const TPO_NAV: NavItem[] = [
  { route: "t-overview", label: "Analytics overview", icon: BarChart3 },
  { route: "t-drives", label: "Drives", icon: Briefcase },
  { route: "t-candidates", label: "Candidates", icon: Users },
];

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
        <GraduationCap className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cx("font-display text-[17px] font-extrabold leading-5", light ? "text-white" : "text-ink")}>PlacePoint</p>
        <p className={cx("truncate text-xs", light ? "text-slate-400" : "text-muted")}>{COLLEGE.name}</p>
      </div>
    </div>
  );
}

function SidebarBody({
  nav,
  route,
  user,
  local,
  onGo,
  onLogout,
  onReset,
}: {
  nav: NavItem[];
  route: string;
  user: User;
  local: boolean;
  onGo: (route: string) => void;
  onLogout: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-navy text-slate-300">
      <div className="px-5 pb-4 pt-6">
        <BrandMark light />
      </div>
      <p className="px-5 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {user.role === "TPO" ? "Placement cell" : "Student portal"}
      </p>
      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3">
        {nav.map((item) => {
          const active = item.route === route;
          return (
            <button
              key={item.route}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onGo(item.route)}
              className={cx(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
              )}
            >
              <item.icon className={cx("size-[18px]", active ? "text-white" : "text-slate-400")} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="m-3 space-y-3 rounded-xl bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <Avatar name={user.name} tone="brand" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.role === "TPO" ? "TPO Admin" : "Student"}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white/10 px-3 text-[13px] font-semibold text-white hover:bg-white/15"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
          {local && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="size-3.5" /> Reset demo data
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Shell({ route, children }: { route: string; children: ReactNode }) {
  const { session, logout, demoLogin } = useAuth();
  const toast = useToast();
  const mode = useBackendMode();
  const [drawer, setDrawer] = useState(false);

  if (!session) return null;
  const user = session.user;
  const nav = user.role === "TPO" ? TPO_NAV : STUDENT_NAV;
  const current = nav.find((n) => n.route === route);

  const go = (r: string) => {
    navigate(r);
    setDrawer(false);
  };
  const switchRole = async (role: Role) => {
    if (role === user.role) return;
    try {
      await demoLogin(role);
      toast.info(role === "TPO" ? "Switched to the TPO Admin view" : "Switched to the Student view");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const reset = async () => {
    try {
      await api.resetDemo();
      toast.success("Demo data restored to its starting state");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const body = (
    <SidebarBody
      nav={nav}
      route={route}
      user={user}
      local={mode === "local"}
      onGo={go}
      onLogout={() => void logout()}
      onReset={() => void reset()}
    />
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-0 h-dvh">{body}</div>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setDrawer(false)} aria-hidden />
          <div className="relative h-full w-72 max-w-[85vw] shadow-pop">
            {body}
            <button
              type="button"
              onClick={() => setDrawer(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="topbar-sticky z-30 border-b border-line bg-card/95 backdrop-blur">
          <div className="gutter flex h-14 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
              className="-ml-1.5 rounded-lg p-1.5 text-ink hover:bg-chip lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <p className="min-w-0 flex-1 truncate font-display text-sm font-bold text-ink">{current?.label ?? "PlacePoint"}</p>
            <span className="hidden md:inline-flex">
              <Badge tone={mode === "server" ? "ok" : "neutral"}>{mode === "server" ? "Connected to live API" : "Demo data in this browser"}</Badge>
            </span>
            <span className="hidden text-xs font-medium text-muted sm:inline">View as</span>
            <Segmented<Role>
              label="Switch demo role"
              value={user.role}
              onChange={(r) => void switchRole(r)}
              options={[
                { value: "STUDENT", label: "Student" },
                { value: "TPO", label: "TPO Admin" },
              ]}
            />
          </div>
        </header>

        <main className="gutter flex-1 pb-10 pt-6 lg:pt-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
        <footer className="gutter pb-6 text-xs text-faint">
          <div className="mx-auto w-full max-w-6xl">
            Demo data is illustrative. Company names appear only as examples; packages, criteria and outcomes are not real offers.
          </div>
        </footer>
      </div>
    </div>
  );
}

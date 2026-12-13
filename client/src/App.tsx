import { useEffect } from "react";
import { Shell } from "./components/Shell";
import { Spinner } from "./components/ui";
import { Landing } from "./pages/Landing";
import { StudentApplications } from "./pages/student/StudentApplications";
import { StudentDrives } from "./pages/student/StudentDrives";
import { StudentHome } from "./pages/student/StudentHome";
import { StudentProfile } from "./pages/student/StudentProfile";
import { TpoCandidates } from "./pages/tpo/TpoCandidates";
import { TpoDrives } from "./pages/tpo/TpoDrives";
import { TpoOverview } from "./pages/tpo/TpoOverview";
import { AuthProvider, useAuth } from "./state/auth";
import { homeRoute, navigate, routeAllowed, useRoute } from "./state/router";
import { ToastProvider } from "./state/toast";

function Screen({ route }: { route: string }) {
  switch (route) {
    case "s-home":
      return <StudentHome />;
    case "s-drives":
      return <StudentDrives />;
    case "s-applications":
      return <StudentApplications />;
    case "s-profile":
      return <StudentProfile />;
    case "t-overview":
      return <TpoOverview />;
    case "t-drives":
      return <TpoDrives />;
    case "t-candidates":
      return <TpoCandidates />;
    default:
      return null;
  }
}

function Routes() {
  const { session, ready } = useAuth();
  const route = useRoute();
  const role = session?.user.role;

  // Role-based access control on the client: a student can never reach a TPO screen, and the reverse.
  // (The API enforces the same rule, so this is only about showing the right screen.)
  useEffect(() => {
    if (!ready || !role) return;
    if (!routeAllowed(route, role)) navigate(homeRoute(role));
  }, [ready, role, route]);

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center text-muted" role="status" aria-label="Loading">
        <Spinner className="size-6" />
      </div>
    );
  }
  if (!session || !role) return <Landing />;
  if (!routeAllowed(route, role)) return null;

  return (
    <Shell route={route}>
      {/* key remounts the screen on every route change so local state never leaks between screens */}
      <Screen key={route} route={route} />
    </Shell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes />
      </AuthProvider>
    </ToastProvider>
  );
}

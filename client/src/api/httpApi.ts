import { ApiError, type Api } from "../types";
import { getSession, setSession } from "./session";

/** Talks to the Express + Prisma backend in /server. Same method names and JSON shapes as the mock API. */
export function createHttpApi(baseUrl: string): Api {
  const base = baseUrl.replace(/\/+$/, "");

  async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const token = getSession()?.token;
    let res: Response;
    try {
      res = await fetch(`${base}/api${path}`, {
        method: init.method ?? "GET",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
      });
    } catch {
      throw new ApiError("Cannot reach the server", 0);
    }
    if (res.status === 204) return undefined as T;
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      if (res.status === 401) setSession(null);
      throw new ApiError(data.message ?? `Request failed (${res.status})`, res.status);
    }
    return data as T;
  }

  return {
    async login(email, password) {
      const s = await request<NonNullable<ReturnType<typeof getSession>>>("/auth/login", { method: "POST", body: { email, password } });
      setSession(s);
      return s;
    },
    async demoLogin(role) {
      const s = await request<NonNullable<ReturnType<typeof getSession>>>("/auth/demo", { method: "POST", body: { role } });
      setSession(s);
      return s;
    },
    async me() {
      if (!getSession()) return null;
      try {
        const { user } = await request<{ user: NonNullable<ReturnType<typeof getSession>>["user"] }>("/auth/me");
        const s = { token: getSession()!.token, user };
        setSession(s);
        return s;
      } catch {
        setSession(null);
        return null;
      }
    },
    async logout() {
      setSession(null);
    },
    getStats: () => request("/stats"),
    getDrives: () => request("/drives"),
    getProfile: () => request("/profile/me"),
    updateProfile: (patch) => request("/profile/me", { method: "PUT", body: patch }),
    getMyApplications: () => request("/applications/mine"),
    apply: (driveId) => request("/applications", { method: "POST", body: { driveId } }),
    getDriveSummaries: () => request("/drives/summary"),
    createDrive: (input) => request("/drives", { method: "POST", body: input }),
    getStudents: () => request("/students"),
    getCandidates: () => request("/applications"),
    setApplicationStatus: (id, status) => request(`/applications/${encodeURIComponent(id)}/status`, { method: "PATCH", body: { status } }),
    getAnalytics: () => request("/analytics"),
    async resetDemo() {
      throw new ApiError("Run `npm run db:seed` in /server to reset the database", 400);
    },
  };
}

/** True when the server answers its health check within the timeout. */
export async function probeServer(baseUrl: string, timeoutMs = 1500): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/health`, { signal: ctrl.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../api";
import type { Role, Session } from "../types";
import { homeRoute, navigate } from "./router";

interface AuthApi {
  session: Session | null;
  /** False until the stored session has been checked. */
  ready: boolean;
  login(email: string, password: string): Promise<void>;
  demoLogin(role: Role): Promise<void>;
  logout(): Promise<void>;
}

const Ctx = createContext<AuthApi | null>(null);

export function useAuth(): AuthApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .me()
      .then((s) => {
        if (alive) setSession(s);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const s = await api.login(email, password);
    setSession(s);
    navigate(homeRoute(s.user.role));
  }, []);

  const demoLogin = useCallback(async (role: Role) => {
    const s = await api.demoLogin(role);
    setSession(s);
    navigate(homeRoute(role));
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setSession(null);
    navigate("welcome");
  }, []);

  const value = useMemo(() => ({ session, ready, login, demoLogin, logout }), [session, ready, login, demoLogin, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

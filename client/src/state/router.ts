import { useSyncExternalStore } from "react";
import type { Role } from "../types";

/** A very small hash router: "#s-drives", "#t-candidates". Hash links work on any static host. */

export const STUDENT_ROUTES = ["s-home", "s-drives", "s-applications", "s-profile"] as const;
export const TPO_ROUTES = ["t-overview", "t-drives", "t-candidates"] as const;

export function homeRoute(role: Role): string {
  return role === "TPO" ? "t-overview" : "s-home";
}

export function routeAllowed(route: string, role: Role): boolean {
  const list: readonly string[] = role === "TPO" ? TPO_ROUTES : STUDENT_ROUTES;
  return list.includes(route);
}

function subscribe(cb: () => void): () => void {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function snapshot(): string {
  return window.location.hash.replace(/^#/, "");
}

export function useRoute(): string {
  return useSyncExternalStore(subscribe, snapshot, () => "");
}

export function navigate(route: string): void {
  if (snapshot() !== route) window.location.hash = route;
  try {
    window.scrollTo({ top: 0 });
  } catch {
    /* not critical */
  }
}

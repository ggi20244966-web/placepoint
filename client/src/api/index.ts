import type { Api } from "../types";
import { dataBus } from "./bus";
import { createHttpApi, probeServer } from "./httpApi";
import { mockApi } from "./mockApi";

/**
 * One `api` object for the whole UI.
 *
 * - If VITE_API_URL is set and the server answers /api/health, every call goes to Express + PostgreSQL.
 * - Otherwise (no URL, server down, or opened as a static page) every call goes to the local mock API,
 *   so the portal always works and the demo never depends on a running backend.
 */
const baseUrl: string = import.meta.env.VITE_API_URL ?? "";

let resolved: Promise<{ impl: Api; mode: BackendMode }> | null = null;
export type BackendMode = "server" | "local";
let currentMode: BackendMode = "local";
const modeListeners = new Set<(m: BackendMode) => void>();

function resolveBackend() {
  if (!resolved) {
    resolved = (async () => {
      if (baseUrl && (await probeServer(baseUrl))) {
        currentMode = "server";
        modeListeners.forEach((fn) => fn("server"));
        return { impl: createHttpApi(baseUrl), mode: "server" as const };
      }
      currentMode = "local";
      modeListeners.forEach((fn) => fn("local"));
      return { impl: mockApi, mode: "local" as const };
    })();
  }
  return resolved;
}

const MUTATIONS = new Set<keyof Api>([
  "login",
  "demoLogin",
  "logout",
  "updateProfile",
  "apply",
  "createDrive",
  "setApplicationStatus",
  "resetDemo",
]);

const methods: (keyof Api)[] = [
  "login", "demoLogin", "me", "logout", "getStats", "getDrives", "getProfile", "updateProfile",
  "getMyApplications", "apply", "getDriveSummaries", "createDrive", "getStudents", "getCandidates",
  "setApplicationStatus", "getAnalytics", "resetDemo",
];

export const api = Object.fromEntries(
  methods.map((name) => [
    name,
    async (...args: unknown[]) => {
      const { impl } = await resolveBackend();
      const result = await (impl[name] as (...a: unknown[]) => Promise<unknown>)(...args);
      if (MUTATIONS.has(name)) dataBus.emit();
      return result;
    },
  ]),
) as unknown as Api;

export function getBackendMode(): BackendMode {
  return currentMode;
}

export function onBackendMode(fn: (m: BackendMode) => void): () => void {
  modeListeners.add(fn);
  return () => modeListeners.delete(fn);
}

/** Start probing right away so the first screen does not wait for it. */
void resolveBackend();

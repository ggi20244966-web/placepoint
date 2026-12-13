import type { Session } from "../types";

const KEY = "placepoint.session.v3";
let memory: Session | null = null;

/** Safe wrappers: storage can be blocked (private windows, sandboxed previews), so fall back to memory. */
export function getSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Session;
  } catch {
    /* use memory */
  }
  return memory;
}

export function setSession(session: Session | null): void {
  memory = session;
  try {
    if (session) window.localStorage.setItem(KEY, JSON.stringify(session));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* memory copy is enough */
  }
}

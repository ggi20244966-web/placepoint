/**
 * One-shot hand-off between screens: "open this drive" or "show candidates for this drive".
 * The next screen calls takeFocus() when it mounts, which also clears it.
 */
type Kind = "drive" | "candidates";

let pending: { kind: Kind; id: string } | null = null;

export function setFocus(kind: Kind, id: string): void {
  pending = { kind, id };
}

export function takeFocus(kind: Kind): string | null {
  if (pending && pending.kind === kind) {
    const id = pending.id;
    pending = null;
    return id;
  }
  return null;
}

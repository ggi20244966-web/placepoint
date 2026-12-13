type Listener = () => void;

const listeners = new Set<Listener>();

/** Tiny change bus. Anything that mutates data calls emit(); screens refetch when it fires. */
export const dataBus = {
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  emit(): void {
    listeners.forEach((fn) => fn());
  },
};

import { useEffect, useState } from "react";
import { dataBus } from "../api/bus";

export interface QueryState<T> {
  data: T | undefined;
  error: string | null;
  loading: boolean;
}

/**
 * Loads data and reloads it whenever anything changes (a drive is posted, a status is updated,
 * another tab writes). The previous result stays on screen while the new one loads.
 */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[] = []): QueryState<T> {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<QueryState<T>>({ data: undefined, error: null, loading: true });

  useEffect(() => dataBus.subscribe(() => setVersion((v) => v + 1)), []);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    fn()
      .then((data) => {
        if (alive) setState({ data, error: null, loading: false });
      })
      .catch((e: unknown) => {
        if (alive) setState((s) => ({ ...s, error: e instanceof Error ? e.message : "Something went wrong", loading: false }));
      });
    return () => {
      alive = false;
    };
    // `fn` is recreated on every render; the version counter and caller deps drive reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);

  return state;
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong";
}

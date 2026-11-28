import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "./api";

type State<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
};

/**
 * Loads data once (and again when `key` changes), with pull-to-refresh support.
 * `load` may change identity every render; only `key` triggers a reload.
 */
export function useApi<T>(load: () => Promise<T>, key = "") {
  const [state, setState] = useState<State<T>>({
    data: null,
    error: null,
    loading: true,
    refreshing: false,
  });
  const loadRef = useRef(load);
  loadRef.current = load;
  const mounted = useRef(true);

  const run = useCallback(async (refreshing: boolean) => {
    setState((s) => ({ ...s, error: null, loading: !refreshing && !s.data, refreshing }));
    try {
      const data = await loadRef.current();
      if (mounted.current) setState({ data, error: null, loading: false, refreshing: false });
    } catch (e) {
      if (mounted.current) {
        setState((s) => ({ ...s, error: errorMessage(e), loading: false, refreshing: false }));
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void run(false);
    return () => {
      mounted.current = false;
    };
  }, [run, key]);

  return {
    ...state,
    reload: () => run(false),
    refresh: () => run(true),
  };
}

import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export interface ApiState<T> {
  data: T | null;
  /** True once a load failed and there is nothing to show. */
  failed: boolean;
  loading: boolean;
  refreshing: boolean;
  /** Pull to refresh. */
  refresh: () => void;
  /** Quiet reload after a write or a Retry. */
  reload: () => Promise<void>;
  setData: (value: T) => void;
}

/**
 * Loads one screen's data, keeps what it has while it reloads, and reloads quietly whenever the screen
 * regains focus, so a shared list is never older than the last visit.
 */
export function useApi<T>(load: () => Promise<T>, key: string): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loader = useRef(load);
  loader.current = load;
  const run = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++run.current;
    try {
      const value = await loader.current();
      if (mine !== run.current) return;
      setData(value);
      setFailed(false);
    } catch {
      if (mine !== run.current) return;
      setFailed(true);
    } finally {
      if (mine === run.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setData(null);
    void reload();
  }, [key, reload]);

  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      void reload();
    }, [reload]),
  );

  const refresh = useCallback(() => {
    setRefreshing(true);
    void reload();
  }, [reload]);

  return { data, failed: failed && data === null, loading: loading && data === null, refreshing, refresh, reload, setData };
}

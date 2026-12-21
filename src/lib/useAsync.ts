import { useCallback, useEffect, useRef, useState } from "react";

/** Runs an async loader on mount / when deps change and tracks loading + error. */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const run = useRef(0);

  const load = useCallback(() => {
    const id = ++run.current;
    setLoading(true);
    setError(null);
    loader()
      .then((result) => run.current === id && setData(result))
      .catch((e: unknown) => run.current === id && setError(e instanceof Error ? e.message : "Something went wrong"))
      .finally(() => run.current === id && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(load, [load]);
  return { data, error, loading, reload: load, setData };
}

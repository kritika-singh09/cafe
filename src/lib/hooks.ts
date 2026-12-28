import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data when `key` changes. With `every`, reloads on that interval while the tab is visible.
 * A response for an old key is ignored.
 */
export function useLoad<T>(load: () => Promise<T>, key: string, every?: number) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key });
  const latest = useRef(load);
  latest.current = load;
  const wanted = useRef(key);
  wanted.current = key;

  const reload = useCallback(async () => {
    const asked = wanted.current;
    try {
      const data = await latest.current();
      if (asked === wanted.current) setState({ key: asked, data });
    } catch (e) {
      if (asked === wanted.current) setState((s) => ({ key: asked, data: s.key === asked ? s.data : undefined, error: (e as Error).message }));
    }
  }, []);

  useEffect(() => {
    void reload();
    if (!every) return;
    const timer = setInterval(() => document.visibilityState === 'visible' && void reload(), every);
    return () => clearInterval(timer);
  }, [key, every, reload]);

  const current = state.key === key;
  return {
    data: state.data,
    error: current ? state.error : undefined,
    loading: !current || (state.data === undefined && !state.error),
    reload,
  };
}

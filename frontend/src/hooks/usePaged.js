import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../utils/errors';
import { getPreferences } from '../utils/preferences';

/**
 * Fetches a Spring Page and keeps paging/filter params in one place.
 * Changing any filter via update() resets to the first page; stale responses are ignored.
 */
export function usePaged(fetcher, initial = {}) {
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const [params, setParams] = useState(() => ({ page: 0, size: getPreferences().pageSize, ...initial }));
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
    fetcherRef.current(clean)
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }); })
      .catch((err) => { if (!cancelled) setState({ data: null, loading: false, error: getErrorMessage(err) }); });
    return () => { cancelled = true; };
  }, [params, tick]);

  // A patch that changes nothing (e.g. an empty search on first render) must not trigger another request.
  const update = useCallback((patch) => setParams((p) => {
    const next = { ...p, ...patch, page: 0 };
    const norm = (v) => v ?? '';
    const keys = new Set([...Object.keys(p), ...Object.keys(next)]);
    const same = [...keys].every((k) => norm(next[k]) === norm(p[k]));
    return same ? p : next;
  }), []);
  const setPage = useCallback((page) => setParams((p) => ({ ...p, page })), []);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, params, update, setPage, reload };
}

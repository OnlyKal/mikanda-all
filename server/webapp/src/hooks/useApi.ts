import { useState, useEffect, useCallback, useRef } from 'react';
import type { AxiosResponse } from 'axios';

// ── Types ───────────────────────────────────────────────────────

interface UseApiState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
}

interface UseApiReturn<T> extends UseApiState<T> {
  refetch: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

interface UseApiOptions {
  /** Skip the initial fetch (manual refetch only) */
  skip?: boolean;
  /** Error message to show instead of generic one */
  errorMessage?: string;
}

// ── Cache ───────────────────────────────────────────────────────

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const DEFAULT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function clearApiCache(key?: string) {
  if (key) cache.delete(key);
  else cache.clear();
}

// ── Hook: useApi ────────────────────────────────────────────────

/**
 * Generic hook for API data fetching with loading, error, caching, and refetch.
 *
 * @param fetcher – Async function returning AxiosResponse<T>
 * @param deps – Dependency array (re-fetches when deps change)
 * @param options – { skip, errorMessage }
 *
 * @example
 * const { data, isLoading, error, refetch } = useApi(
 *   () => demarcheService.getDemarches({ page: 1 }),
 *   [page]
 * );
 */
export function useApi<T>(
  fetcher: () => Promise<AxiosResponse<T>>,
  deps: unknown[] = [],
  options: UseApiOptions = {},
): UseApiReturn<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    isLoading: !options.skip,
    error: null,
  });
  const mountedRef = useRef(true);

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await fetcher();
      if (mountedRef.current) {
        setState({ data: response.data, isLoading: false, error: null });
      }
    } catch (err) {
      if (mountedRef.current) {
        const message = options.errorMessage
          || (err instanceof Error ? err.message : 'Une erreur est survenue.');
        setState(prev => ({ ...prev, isLoading: false, error: message }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    mountedRef.current = true;
    if (!options.skip) execute();
    return () => { mountedRef.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [execute, options.skip]);

  const setData = useCallback<React.Dispatch<React.SetStateAction<T | null>>>(
    (value) => {
      setState(prev => ({
        ...prev,
        data: typeof value === 'function' ? (value as (prev: T | null) => T | null)(prev.data) : value,
      }));
    },
    [],
  );

  return { ...state, refetch: execute, setData };
}

// ── Hook: useApiCached ──────────────────────────────────────────

/**
 * Like useApi, but caches response by key to avoid redundant fetches.
 *
 * @example
 * const { data } = useApiCached(
 *   'categories',
 *   () => demarcheService.getCategories(),
 * );
 */
export function useApiCached<T>(
  cacheKey: string,
  fetcher: () => Promise<AxiosResponse<T>>,
  options: UseApiOptions & { ttl?: number } = {},
): UseApiReturn<T> {
  const ttl = options.ttl ?? DEFAULT_CACHE_TTL;
  const cached = cache.get(cacheKey) as CacheEntry<T> | undefined;
  const isFresh = cached && Date.now() - cached.timestamp < ttl;

  const [state, setState] = useState<UseApiState<T>>({
    data: isFresh ? cached.data : null,
    isLoading: !isFresh && !options.skip,
    error: null,
  });
  const mountedRef = useRef(true);

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await fetcher();
      if (mountedRef.current) {
        cache.set(cacheKey, { data: response.data, timestamp: Date.now() });
        setState({ data: response.data, isLoading: false, error: null });
      }
    } catch (err) {
      if (mountedRef.current) {
        const message = options.errorMessage
          || (err instanceof Error ? err.message : 'Une erreur est survenue.');
        setState(prev => ({ ...prev, isLoading: false, error: message }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    mountedRef.current = true;
    if (!options.skip && !isFresh) execute();
    return () => { mountedRef.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [execute, options.skip]);

  const setData = useCallback<React.Dispatch<React.SetStateAction<T | null>>>(
    (value) => {
      setState(prev => ({
        ...prev,
        data: typeof value === 'function' ? (value as (prev: T | null) => T | null)(prev.data) : value,
      }));
    },
    [],
  );

  return { ...state, refetch: execute, setData };
}

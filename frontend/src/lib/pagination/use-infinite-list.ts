/**
 * @fileoverview Infinite-scroll list hook (cursor-backed).
 *
 * Replaces server-driven prev/next navigation with "load more on scroll": the
 * first page is rendered server-side and handed in as `initial`; subsequent
 * pages are fetched client-side from a `/api/v1/**` route and appended. An
 * IntersectionObserver sentinel drives loading, and accumulation restarts
 * whenever the query (filters/sort, via `resetKey`) changes.
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface InfiniteMeta {
  hasNext?: boolean;
  nextCursor?: null | string;
  total?: null | number;
}

export interface InfinitePage<T> {
  data: T[];
  meta?: InfiniteMeta;
}

/**
 * Fetch the next page from a BFF route, carrying the current filters/sort
 * (`search`, an already-serialized query string) plus the cursor.
 */
export async function fetchInfinitePage<T>(
  base: string,
  search: string,
  cursor: string,
): Promise<InfinitePage<T>> {
  const params = new URLSearchParams(search);
  params.set('cursor', cursor);
  const res = await fetch(`${base}?${params.toString()}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return (await res.json()) as InfinitePage<T>;
}

export interface UseInfiniteListReturn<T> {
  items: T[];
  hasNext: boolean;
  isLoadingMore: boolean;
  error: boolean;
  /** Ref callback for the sentinel element that triggers the next load. */
  sentinelRef: (node: HTMLElement | null) => void;
  /** Re-attempt the last (failed) load. */
  retry: () => void;
}

export function useInfiniteList<T>(opts: {
  /** Server-rendered first page. */
  initial: InfinitePage<T>;
  /** When this changes (e.g. filters/sort), accumulation restarts. */
  resetKey: string;
  /** Fetch the page that follows `cursor`. */
  fetchMore: (cursor: string) => Promise<InfinitePage<T>>;
}): UseInfiniteListReturn<T> {
  const { initial, resetKey, fetchMore } = opts;

  const [items, setItems] = useState<T[]>(initial.data);
  const [cursor, setCursor] = useState<null | string>(
    initial.meta?.nextCursor ?? null,
  );
  const [hasNext, setHasNext] = useState<boolean>(
    Boolean(initial.meta?.hasNext),
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [isIntersecting, setIsIntersecting] = useState(false);

  // Latest values/closures kept in refs so `loadMore` stays referentially stable.
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;
  const loadingRef = useRef(false);
  const fetchMoreRef = useRef(fetchMore);
  fetchMoreRef.current = fetchMore;

  // Restart from the fresh server-rendered first page when the query changes.
  useEffect(() => {
    setItems(initial.data);
    setCursor(initial.meta?.nextCursor ?? null);
    setHasNext(Boolean(initial.meta?.hasNext));
    setIsLoadingMore(false);
    setError(false);
    // `initial.*` is read fresh on each resetKey change by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return;
    const c = cursorRef.current;
    if (!c) return;
    loadingRef.current = true;
    setIsLoadingMore(true);
    setError(false);
    try {
      const page = await fetchMoreRef.current(c);
      setItems((prev) => [...prev, ...(page.data ?? [])]);
      setCursor(page.meta?.nextCursor ?? null);
      setHasNext(Boolean(page.meta?.hasNext));
    } catch {
      setError(true);
    } finally {
      loadingRef.current = false;
      setIsLoadingMore(false);
    }
  }, []);

  // Keep loading while the sentinel stays in view and there's more to fetch.
  useEffect(() => {
    if (isIntersecting && hasNext && !isLoadingMore && !error) {
      loadMore();
    }
  }, [isIntersecting, hasNext, isLoadingMore, error, loadMore]);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useCallback((node: HTMLElement | null) => {
    observerRef.current?.disconnect();
    if (!node) return;
    observerRef.current = new IntersectionObserver(
      (entries) => setIsIntersecting(entries[0]?.isIntersecting ?? false),
      { rootMargin: '300px 0px' },
    );
    observerRef.current.observe(node);
  }, []);
  useEffect(() => () => observerRef.current?.disconnect(), []);

  const retry = useCallback(() => {
    setError(false);
    loadMore();
  }, [loadMore]);

  return { items, hasNext, isLoadingMore, error, sentinelRef, retry };
}

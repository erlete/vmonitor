'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type SortDir = 'asc' | 'desc';

/**
 * URL-backed table sort state.
 *
 * Reads the `sort=key:dir` query param (falling back to the table's default) and
 * returns the effective key/dir plus a click handler that cycles a column
 * **ascending → descending → cleared** (reverting to the table default). Clearing
 * also drops the pagination `cursor` so the list restarts from the first page.
 *
 * Designed for the server-rendered list pages: the handler `router.push`es the
 * new URL, the server component re-reads `searchParams` and re-fetches.
 */
export function useTableSort(defaultKey: string, defaultDir: SortDir = 'desc') {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const raw = sp.get('sort');
  const [rawKey, rawDir] = raw ? raw.split(':') : [];
  const key = rawKey || defaultKey;
  const dir: SortDir =
    rawDir === 'asc' ? 'asc' : rawDir === 'desc' ? 'desc' : defaultDir;

  function onSort(k: string) {
    const params = new URLSearchParams(sp.toString());
    let next: null | string;
    if (k !== key) {
      next = `${k}:asc`;
    } else if (dir === 'asc') {
      next = `${k}:desc`;
    } else {
      // desc → clear (revert to default). The default column simply toggles back
      // to ascending so it never lands on a no-op.
      next = k === defaultKey ? `${k}:asc` : null;
    }
    if (next) params.set('sort', next);
    else params.delete('sort');
    params.delete('cursor');
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return { dir, key, onSort };
}

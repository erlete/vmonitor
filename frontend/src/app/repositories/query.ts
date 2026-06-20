/**
 * @fileoverview Repositories list: UI search-params → backend query mapping.
 * Shared by the server page (first page) and the `/api/v1/repositories` route
 * (subsequent infinite-scroll pages).
 */

export interface RepositoriesInitial {
  limit: number;
  q: string;
}

export function parseRepositoriesQuery(p: URLSearchParams): {
  query: Record<string, unknown>;
  initial: RepositoriesInitial;
} {
  const cursor = p.get('cursor') || undefined;
  const limit = Math.min(100, Math.max(1, Number(p.get('limit')) || 25));
  const q = p.get('q')?.trim() || '';
  const sort = p.getAll('sort').filter(Boolean);

  const query: Record<string, unknown> = {
    limit,
    sort: sort.length ? sort : ['ghPushedAt:desc'],
  };
  if (cursor) query.cursor = cursor;
  else query.includeTotal = true;
  if (q) query.softGhNameILike = `%${q}%`;

  return { query, initial: { limit, q } };
}

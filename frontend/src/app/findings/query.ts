/**
 * @fileoverview Findings list: UI search-params → backend query mapping.
 * Shared by the server page (first page) and the `/api/v1/findings` route
 * (subsequent infinite-scroll pages) so the two never drift.
 */

export interface FindingsInitial {
  ecosystem: string[];
  fixable: boolean;
  limit: number;
  q: string;
  reachability: string[];
  severity: string[];
}

export function parseFindingsQuery(p: URLSearchParams): {
  query: Record<string, unknown>;
  initial: FindingsInitial;
} {
  const cursor = p.get('cursor') || undefined;
  const limit = Math.min(Math.max(Number(p.get('limit')) || 25, 1), 200);
  const severity = p.getAll('severity').filter(Boolean);
  const ecosystem = p.getAll('ecosystem').filter(Boolean);
  const reachability = p.getAll('reachability').filter(Boolean);
  const fixable = p.get('fixable') === 'true';
  const q = p.get('q')?.trim() || undefined;
  const sort = p.getAll('sort').filter(Boolean);

  const query: Record<string, unknown> = { limit };
  // Only the first page needs the (expensive) total count.
  if (cursor) query.cursor = cursor;
  else query.includeTotal = true;
  if (severity.length) query.softSeverityIn = severity;
  if (ecosystem.length) query.softEcosystemIn = ecosystem;
  if (reachability.length) query.softReachabilityIn = reachability;
  if (fixable) query.softIsFixableEq = true;
  if (q) query.softPackageNameContains = q;
  if (sort.length) query.sort = sort;

  return {
    query,
    initial: { ecosystem, fixable, limit, q: q ?? '', reachability, severity },
  };
}

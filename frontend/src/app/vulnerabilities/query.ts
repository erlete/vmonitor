/**
 * @fileoverview Vulnerabilities (clusters) list: UI search-params → backend
 * query mapping. Shared by the server page (first page) and the
 * `/api/v1/vulnerabilities` route (subsequent infinite-scroll pages).
 */

export interface VulnerabilitiesInitial {
  affectedOnly: boolean;
  limit: number;
  q: string;
  severity: string[];
  status: string;
}

export function parseVulnerabilitiesQuery(p: URLSearchParams): {
  query: Record<string, unknown>;
  initial: VulnerabilitiesInitial;
} {
  const cursor = p.get('cursor') || undefined;
  const limit = Math.min(Math.max(Number(p.get('limit')) || 25, 1), 200);
  const severity = p.getAll('severity').filter(Boolean);
  const status = p.get('status') || undefined;
  const q = p.get('q')?.trim() || undefined;
  // Default to vulnerabilities that actually affect a monitored repo; the
  // toggle sends affected=all to browse the full imported advisory corpus.
  const affectedOnly = p.get('affected') !== 'all';
  const sort = p.getAll('sort').filter(Boolean);

  const query: Record<string, unknown> = { limit };
  if (cursor) query.cursor = cursor;
  else query.includeTotal = true;
  if (severity.length) query.softSeverityIn = severity;
  if (status) query.softStatusEq = status;
  if (q) query.softCanonicalIdContains = q;
  if (affectedOnly) query.softAffectedEq = true;
  if (sort.length) query.sort = sort;

  return {
    query,
    initial: {
      affectedOnly,
      limit,
      q: q ?? '',
      severity,
      status: status ?? '',
    },
  };
}

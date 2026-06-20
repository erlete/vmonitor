/**
 * @fileoverview Search-param helpers shared by server pages and BFF routes.
 */

/**
 * Flatten Next's awaited `searchParams` record into a `URLSearchParams`,
 * preserving repeated keys (e.g. `?severity=high&severity=low`). This lets a
 * server page and its matching `/api/v1/**` route handler run the *same*
 * UI-param → backend-query mapping from a single parser.
 */
export function recordToSearchParams(
  sp: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const v of value) p.append(key, v);
    } else {
      p.append(key, value);
    }
  }
  return p;
}

/**
 * @fileoverview Sort utilities for query building
 *
 * Handles sort parameter parsing, normalization, and tie-breaker enforcement.
 */

import { InvalidSortError } from '../errors';
import type { SortValue } from '../types/types';

/**
 * Parses a sort string into a SortValue object.
 *
 * Format: "field:direction" where direction is "asc" or "desc"
 *
 * @param sortStr - Sort string from query parameter
 * @param allowedKeys - Set of allowed field keys
 * @returns Parsed SortValue
 * @throws {InvalidSortError} If format is invalid or field not allowed
 *
 * @example
 * parseSortValue('createdAt:desc', new Set(['createdAt', 'id']))
 * // Returns: { key: 'createdAt', dir: 'desc' }
 */
export function parseSortValue<K extends string>(
  sortStr: string,
  allowedKeys: Set<K>,
): SortValue<K> {
  const [key, dir] = sortStr.split(':');

  if (!key || !dir) {
    throw new InvalidSortError(
      `Format must be "field:direction", got: ${sortStr}`,
    );
  }

  if (!allowedKeys.has(key as K)) {
    throw new InvalidSortError(
      `Field "${key}" is not sortable. Allowed: ${Array.from(allowedKeys).join(', ')}`,
    );
  }

  if (dir !== 'asc' && dir !== 'desc') {
    throw new InvalidSortError(
      `Direction must be "asc" or "desc", got: ${dir}`,
    );
  }

  return { dir, key: key as K };
}

/**
 * Parses sort parameter(s) from query string.
 *
 * Supports:
 * - Single sort: ?sort=createdAt:desc
 * - Multiple sorts: ?sort=status:asc,createdAt:desc,id:desc
 * - Array format: ?sort=status:asc&sort=createdAt:desc
 *
 * @param rawSort - Raw sort value(s) from query parameter
 * @param allowedKeys - Set of allowed field keys
 * @param maxSorts - Maximum number of sorts allowed (excluding tie-breaker)
 * @returns Array of SortValue objects
 * @throws {InvalidSortError} If parsing fails or limits exceeded
 *
 * @example
 * parseSortParam('createdAt:desc,id:desc', new Set(['createdAt', 'id']), 3)
 * // Returns: [{ key: 'createdAt', dir: 'desc' }, { key: 'id', dir: 'desc' }]
 */
export function parseSortParam<K extends string>(
  rawSort: unknown,
  allowedKeys: Set<K>,
  maxSorts: number,
): SortValue<K>[] {
  if (!rawSort) return [];

  // Handle array format (multiple query params)
  const sortStrings = Array.isArray(rawSort) ? rawSort : [rawSort];

  // Parse each sort string (may contain comma-separated values)
  const allSorts: SortValue<K>[] = [];

  for (const sortStr of sortStrings) {
    const str = String(sortStr).trim();
    if (!str) continue;

    // Split by comma for comma-separated format
    const parts = str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const part of parts) {
      allSorts.push(parseSortValue(part, allowedKeys));
    }
  }

  // Enforce maximum sorts limit
  if (allSorts.length > maxSorts) {
    throw new InvalidSortError(
      `Too many sort fields. Maximum ${maxSorts} allowed (excluding tie-breaker), got ${allSorts.length}`,
    );
  }

  return allSorts;
}

/**
 * Ensures a tie-breaker is present in the sort list.
 *
 * The tie-breaker ensures stable ordering when multiple rows have
 * the same values for all sort fields. It's automatically added
 * if not already present.
 *
 * @param sorts - User-provided sorts
 * @param tiebreaker - Required tie-breaker field
 * @returns Sort array with tie-breaker appended (if needed)
 *
 * @example
 * ensureTiebreaker(
 *   [{ key: 'createdAt', dir: 'desc' }],
 *   { key: 'id', dir: 'desc' }
 * )
 * // Returns: [{ key: 'createdAt', dir: 'desc' }, { key: 'id', dir: 'desc' }]
 */
export function ensureTiebreaker<K extends string>(
  sorts: readonly SortValue<K>[],
  tiebreaker: SortValue<K>,
): SortValue<K>[] {
  // Check if tie-breaker already present
  const hasTiebreaker = sorts.some((s) => s.key === tiebreaker.key);

  if (hasTiebreaker) {
    return Array.from(sorts);
  }

  // Append tie-breaker
  return [...sorts, tiebreaker];
}

/**
 * Serializes a sort array to string format for display/logging.
 *
 * @param sorts - Array of SortValue objects
 * @returns Array of "field:direction" strings
 *
 * @example
 * serializeSortArray([
 *   { key: 'createdAt', dir: 'desc' },
 *   { key: 'id', dir: 'desc' }
 * ])
 * // Returns: ['createdAt:desc', 'id:desc']
 */
export function serializeSortArray<K extends string>(
  sorts: readonly SortValue<K>[],
): string[] {
  return sorts.map((s) => `${s.key}:${s.dir}`);
}

/**
 * Normalizes sort configuration for a query.
 *
 * Process:
 * 1. Parse user-provided sort (or use defaults)
 * 2. Ensure tie-breaker is present
 * 3. Return normalized array
 *
 * @param rawSort - Raw sort value from query parameter
 * @param allowedKeys - Set of allowed field keys
 * @param maxSorts - Maximum sorts allowed
 * @param defaults - Default sorts when none provided
 * @param tiebreaker - Required tie-breaker
 * @returns Normalized sort array with tie-breaker
 *
 * @example
 * normalizeSortConfig(
 *   query.sort,
 *   new Set(['createdAt', 'ghName', 'id']),
 *   3,
 *   [{ key: 'createdAt', dir: 'desc' }],
 *   { key: 'id', dir: 'desc' }
 * )
 */
export function normalizeSortConfig<K extends string>(
  rawSort: unknown,
  allowedKeys: Set<K>,
  maxSorts: number,
  defaults: readonly SortValue<K>[],
  tiebreaker: SortValue<K>,
): SortValue<K>[] {
  let sorts: SortValue<K>[];

  if (!rawSort) {
    // No sort provided - use defaults
    sorts = Array.from(defaults);
  } else {
    // Parse provided sort
    sorts = parseSortParam(rawSort, allowedKeys, maxSorts);

    // If parsing returned empty, use defaults
    if (sorts.length === 0) {
      sorts = Array.from(defaults);
    }
  }

  // Ensure tie-breaker is present
  return ensureTiebreaker(sorts, tiebreaker);
}

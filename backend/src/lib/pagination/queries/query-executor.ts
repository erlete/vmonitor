/**
 * @fileoverview Query executor for cursor pagination
 *
 * Implements the core pagination logic that:
 * - Parses and validates sort/filter parameters
 * - Applies cursor-based keyset pagination to QueryBuilder
 * - Generates next/prev cursors
 * - Optionally calculates total counts
 */

import type { SelectQueryBuilder } from 'typeorm';
import {
  decodeCursor,
  encodeCursor,
  makeQueryHash,
  validateCursorContext,
} from '../cursors/cursor-utils';
import { InvalidCursorError } from '../errors';
import {
  applyFiltersToQb,
  extractNormalizedFilters,
  serializeFilters,
} from '../filters/filter-utils';
import { normalizeSortConfig, serializeSortArray } from '../sorts/sort-utils';
import type {
  CursorPaginationResponse,
  CursorPayload,
  FilterFieldSpec,
  PaginationSchema,
  SortValue,
} from '../types/types';

/**
 * Options for executing a cursor-paginated query.
 *
 * @template TDto - DTO type for response items
 */
export interface ExecuteCursorQueryOptions<TDto> {
  /** Pagination schema definition created with definePaginationSchema */
  schema: PaginationSchema<TDto>;
  /** TypeORM QueryBuilder instance (with alias matching schema.alias) */
  queryBuilder: SelectQueryBuilder<any>;
  /** Query parameters from HTTP request */
  query: Record<string, unknown>;
  /** HMAC secret for cursor signing/verification */
  secret: string;
  /** Optional transform function to convert entities to DTOs */
  transform?: (entity: any) => TDto;
}

/**
 * Executes a cursor-paginated query with sorting, filtering, and cursor navigation.
 *
 * This is the main entry point for pagination. It:
 * - Parses and validates sort/filter parameters
 * - Applies keyset pagination using cursor boundaries
 * - Generates next/prev cursors for navigation
 * - Optionally calculates total/remaining counts
 * - Returns a structured response with data and metadata
 *
 * @template TDto - DTO type for response items
 * @param options - Query execution options
 * @param options.schema - Pagination schema (from definePaginationSchema)
 * @param options.queryBuilder - TypeORM query builder
 * @param options.query - Query parameters from client
 * @param options.secret - HMAC secret for cursor signing
 * @param options.transform - Optional entity-to-DTO transform function
 * @returns Promise resolving to paginated response with data and metadata
 * @throws {InvalidSortError} If sort parameters are invalid
 * @throws {InvalidCursorError} If cursor is tampered or invalid
 *
 * @example
 * // Basic usage in controller
 * const qb = this.repo.createQueryBuilder('repo');
 * const result = await executeCursorQuery({
 *   schema: repositoryPaginationSchema.schema,
 *   queryBuilder: qb,
 *   query: request.query,
 *   secret: process.env.PAGINATION_SECRET!,
 * });
 *
 * @example
 * // With transform function
 * const result = await executeCursorQuery({
 *   schema: mySchema.schema,
 *   queryBuilder: qb,
 *   query,
 *   secret: process.env.SECRET!,
 *   transform: (entity) => new MyDto(entity),
 * });
 */
export async function executeCursorQuery<TDto>(
  options: ExecuteCursorQueryOptions<TDto>,
): Promise<CursorPaginationResponse<TDto>> {
  const { query, queryBuilder: qb, schema, secret, transform } = options;

  const sorting = schema.sorting;
  if (!sorting) {
    throw new Error(
      `Pagination schema "${schema.scope}" requires a sorting configuration for cursor pagination.`,
    );
  }
  const hardSpecs = (schema.filtering?.hard ?? {}) as Record<
    string,
    FilterFieldSpec
  >;
  const softSpecs = (schema.filtering?.soft ?? {}) as Record<
    string,
    FilterFieldSpec
  >;

  // Normalize limit and includeTotal
  const limit = Math.min(
    Math.max(1, Number(query.limit) || schema.pagination.defaultLimit),
    schema.pagination.maxLimit,
  );

  const includeTotal =
    query.includeTotal !== undefined
      ? query.includeTotal === true || query.includeTotal === 'true'
      : schema.pagination.includeTotalDefault;

  const includeRemaining =
    query.includeRemaining !== undefined
      ? query.includeRemaining === true || query.includeRemaining === 'true'
      : schema.pagination.includeRemainingDefault;

  // Parse and normalize sort
  const allowedSortKeys = new Set(Object.keys(sorting.keys));
  const sortConfig = normalizeSortConfig(
    query.sort,
    allowedSortKeys,
    sorting.maxSorts,
    sorting.defaults,
    sorting.tiebreaker,
  );

  // Extract and normalize filters
  const normalizedFilters = extractNormalizedFilters(
    hardSpecs,
    softSpecs,
    query,
  );

  // Combine specs for applying to QueryBuilder
  const allFilterSpecs = {
    ...hardSpecs,
    ...softSpecs,
  };

  // Generate query hash
  const queryHash = makeQueryHash({
    filters: normalizedFilters,
    sort: sortConfig,
  });

  // Handle cursor
  let cursorPayload: CursorPayload<string> | null = null;
  let cursorDir: 'next' | 'prev' | null = null;

  if (query.cursor && typeof query.cursor === 'string') {
    try {
      cursorPayload = decodeCursor<string>(query.cursor, secret);
      validateCursorContext(cursorPayload, schema.scope, queryHash);
      cursorDir = cursorPayload.dir;
    } catch (err) {
      if (err instanceof InvalidCursorError) {
        cursorPayload = null;
        cursorDir = null;
      } else {
        throw err;
      }
    }
  }

  // Apply filters
  applyFiltersToQb(qb, allFilterSpecs, normalizedFilters, schema.alias);

  // Apply sort
  applySortToQb(qb, sortConfig, sorting.keys, schema.alias);

  // Calculate total BEFORE cursor boundaries (so it's the true total, not remaining from cursor)
  let total: number | undefined;
  if (includeTotal) {
    const countQb = qb.clone();
    total = await countQb.getCount();
  }

  // Apply cursor boundary
  if (cursorPayload && cursorDir) {
    applyCursorBoundaryToQb(
      qb,
      cursorPayload,
      sortConfig,
      sorting.keys,
      schema.alias,
      cursorDir,
    );
  }

  // Calculate remaining count AFTER cursor boundaries (shows items left from current position)
  let remaining: number | undefined;
  if (includeRemaining) {
    const remainingQb = qb.clone();
    remaining = await remainingQb.getCount();
  }

  // Fetch page + boundary check
  // We fetch limit+1 items to determine if there are more pages
  const fetchLimit = limit + 1;
  qb.take(fetchLimit);

  const rawItems = await qb.getMany();

  // Determine boundaries and slice page items
  let hasNext = false;
  let hasPrev = false;
  let pageItems = rawItems;

  if (!cursorDir) {
    // First page (no cursor)
    hasNext = rawItems.length > limit;
    hasPrev = false;
    pageItems = rawItems.slice(0, limit);
  } else if (cursorDir === 'next') {
    // Next page: all fetched items are after the cursor boundary
    hasNext = rawItems.length > limit;
    hasPrev = true;
    pageItems = rawItems.slice(0, limit);
  } else {
    // Previous page: reverse the order
    hasNext = true;
    hasPrev = rawItems.length > limit;
    pageItems = rawItems.slice(0, limit).reverse();
  }

  // Transform items
  const data: TDto[] = transform
    ? pageItems.map(transform)
    : (pageItems as unknown as TDto[]);

  // Generate cursors
  const now = Math.floor(Date.now() / 1000);

  let nextCursor: string | undefined;
  let prevCursor: string | undefined;

  if (hasNext && pageItems.length > 0) {
    const lastItem = pageItems[pageItems.length - 1];
    const nextValues = extractSortValues(lastItem, sortConfig, sorting.keys);

    nextCursor = encodeCursor(
      {
        dir: 'next',
        iat: now,
        qh: queryHash,
        scope: schema.scope,
        sort: sortConfig,
        v: 1,
        values: nextValues,
      },
      secret,
    );
  }

  if (hasPrev && pageItems.length > 0) {
    const firstItem = pageItems[0];
    const prevValues = extractSortValues(firstItem, sortConfig, sorting.keys);

    prevCursor = encodeCursor(
      {
        dir: 'prev',
        iat: now,
        qh: queryHash,
        scope: schema.scope,
        sort: sortConfig,
        v: 1,
        values: prevValues,
      },
      secret,
    );
  }

  // Build response meta
  const meta: any = {
    count: data.length,
    filtersApplied: serializeFilters(normalizedFilters),
    hasNext,
    hasPrev,
    limit,
    nextCursor,
    prevCursor,
    sortApplied: serializeSortArray(sortConfig),
  };

  // Only include total if it was requested
  if (includeTotal && total !== undefined) {
    meta.total = total;
  }

  // Only include remaining if it was requested
  if (includeRemaining && remaining !== undefined) {
    meta.remaining = remaining;
  }

  return {
    data,
    meta,
  };
}

/**
 * Applies sort configuration to a QueryBuilder.
 *
 * Adds ORDER BY clauses for each sort field in the configuration.
 * The order matters: sorts are applied in sequence, creating a
 * multi-column sort.
 *
 * @template TSortKey - Union type of sort key names
 * @param qb - TypeORM QueryBuilder to modify
 * @param sortConfig - Normalized sort configuration array
 * @param sortSpecs - Map of sort keys to their field specifications
 * @param alias - Entity alias used in QueryBuilder
 *
 * @example
 * applySortToQb(
 *   qb,
 *   [{ key: 'createdAt', dir: 'desc' }, { key: 'id', dir: 'desc' }],
 *   { createdAt: { column: 'repo.createdAt' }, id: { column: 'repo.id' } },
 *   'repo'
 * );
 * // Adds: ORDER BY repo.createdAt DESC, repo.id DESC
 */
/**
 * Resolves the SQL expression to sort/seek on for a field spec. When the spec
 * declares a `coalesceNull` sentinel, the (nullable) column is wrapped in
 * COALESCE so it is non-null in the ORDER BY and the keyset seek alike - the
 * extracted cursor value is coalesced to the same sentinel, keeping the
 * comparison consistent. The sentinel is a developer-defined finite number, so
 * inlining it is injection-safe.
 */
function sortColumnExpr(spec: {
  coalesceNull?: number;
  column: string;
}): string {
  return spec.coalesceNull != null && Number.isFinite(spec.coalesceNull)
    ? `COALESCE(${spec.column}, ${spec.coalesceNull})`
    : spec.column;
}

function applySortToQb<TSortKey extends string>(
  qb: SelectQueryBuilder<any>,
  sortConfig: readonly SortValue<TSortKey>[],
  sortSpecs: Record<TSortKey, any>,
  alias: string,
): void {
  for (const sort of sortConfig) {
    const spec = sortSpecs[sort.key];
    if (!spec) continue;

    const order = sort.dir === 'asc' ? 'ASC' : 'DESC';
    qb.addOrderBy(sortColumnExpr(spec), order);
  }
}

/**
 * Applies cursor boundary conditions to QueryBuilder for keyset pagination.
 *
 * Implements lexicographic comparison for multi-column sorting:
 * - For "next": WHERE (col1, col2, ...) > (val1, val2, ...)
 * - For "prev": WHERE (col1, col2, ...) < (val1, val2, ...)
 *
 * The WHERE clause expands to:
 * col1 > val1 OR (col1 = val1 AND col2 > val2) OR ...
 *
 * For "prev" direction, also reverses the ORDER BY to fetch items
 * before the cursor.
 *
 * @template TSortKey - Union type of sort key names
 * @param qb - TypeORM QueryBuilder to modify
 * @param payload - Decoded cursor payload with boundary values
 * @param sortConfig - Normalized sort configuration
 * @param sortSpecs - Map of sort keys to field specifications
 * @param alias - Entity alias (unused in current implementation)
 * @param dir - Pagination direction ('next' or 'prev')
 *
 * @example
 * applyCursorBoundaryToQb(
 *   qb,
 *   { values: { createdAt: '2024-01-09', id: '123' }, ... },
 *   [{ key: 'createdAt', dir: 'desc' }, { key: 'id', dir: 'desc' }],
 *   sortSpecs,
 *   'repo',
 *   'next'
 * );
 * // Adds: WHERE (createdAt < :cursor_cmp_0) OR (createdAt = :cursor_eq_0_1 AND id < :cursor_cmp_1)
 */
function applyCursorBoundaryToQb<TSortKey extends string>(
  qb: SelectQueryBuilder<any>,
  payload: CursorPayload<TSortKey>,
  sortConfig: readonly SortValue<TSortKey>[],
  sortSpecs: Record<TSortKey, any>,
  alias: string,
  dir: 'next' | 'prev',
): void {
  const columns: string[] = [];
  const values: unknown[] = [];
  const directions: ('asc' | 'desc')[] = [];

  for (const sort of sortConfig) {
    const spec = sortSpecs[sort.key];
    if (!spec) continue;

    columns.push(sortColumnExpr(spec));
    values.push(payload.values[sort.key]);
    directions.push(sort.dir);
  }

  if (columns.length === 0) return;

  // Build WHERE clause using lexicographic comparison
  // For next: (col1, col2, ...) > (val1, val2, ...)
  // For prev: (col1, col2, ...) < (val1, val2, ...)
  // This expands to: col1 > val1 OR (col1 = val1 AND col2 > val2) OR ...

  const whereParts: string[] = [];
  const params: Record<string, unknown> = {};

  for (let i = 0; i < columns.length; i++) {
    const conditions: string[] = [];

    // Add equality conditions for all previous columns
    for (let j = 0; j < i; j++) {
      const paramName = `cursor_eq_${j}_${i}`;
      conditions.push(`${columns[j]} = :${paramName}`);
      params[paramName] = values[j];
    }

    // Add comparison for current column
    // For "next" direction: ASC uses >, DESC uses <
    // For "prev" direction: reverse the operators
    let compareOp: string;
    if (dir === 'next') {
      compareOp = directions[i] === 'asc' ? '>' : '<';
    } else {
      compareOp = directions[i] === 'asc' ? '<' : '>';
    }

    const paramName = `cursor_cmp_${i}`;
    conditions.push(`${columns[i]} ${compareOp} :${paramName}`);
    params[paramName] = values[i];

    // Combine with AND
    whereParts.push(`(${conditions.join(' AND ')})`);
  }

  // Combine all parts with OR
  qb.andWhere(`(${whereParts.join(' OR ')})`, params);

  if (dir === 'prev') {
    (qb as any).expressionMap.orderBys = [];

    for (const sort of sortConfig) {
      const spec = sortSpecs[sort.key];
      if (!spec) continue;

      const reversedOrder = sort.dir === 'asc' ? 'DESC' : 'ASC';
      qb.addOrderBy(sortColumnExpr(spec), reversedOrder);
    }
  }
}

/**
 * Extracts sort values from an entity for cursor generation.
 *
 * Retrieves the values of all sort fields from an entity instance.
 * These values become the boundary for the next/prev cursor.
 *
 * Date fields are automatically converted to ISO string format
 * for stable serialization in the cursor payload.
 *
 * @template TSortKey - Union type of sort key names
 * @param entity - Entity instance to extract values from
 * @param sortConfig - Normalized sort configuration
 * @param sortSpecs - Map of sort keys to field specifications
 * @returns Record mapping sort keys to their values
 *
 * @example
 * const values = extractSortValues(
 *   repository,
 *   [{ key: 'createdAt', dir: 'desc' }, { key: 'id', dir: 'desc' }],
 *   { createdAt: { type: 'date', ... }, id: { type: 'uuid', ... } }
 * );
 * // Returns: { createdAt: '2024-01-09T12:00:00Z', id: '123e4567-...' }
 */
function extractSortValues<TSortKey extends string>(
  entity: any,
  sortConfig: readonly SortValue<TSortKey>[],
  sortSpecs: Record<TSortKey, any>,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const sort of sortConfig) {
    const spec = sortSpecs[sort.key];
    if (!spec) continue;

    // The sort key itself is the property name on the entity
    // (e.g., 'ghCreatedAt', 'id') since that's how we define the schema
    let value: any = entity[sort.key as string];

    // Mirror the COALESCE applied to a nullable sort column in SQL so the cursor
    // boundary compares against the same sentinel the ORDER BY/seek used.
    if (
      (value === null || value === undefined) &&
      spec.coalesceNull != null &&
      Number.isFinite(spec.coalesceNull)
    ) {
      value = spec.coalesceNull;
    }

    if (spec.type === 'date' && value instanceof Date) {
      value = value.toISOString();
    }

    values[sort.key] = value;
  }

  return values;
}

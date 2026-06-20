/**
 * @fileoverview Core types for cursor pagination library
 *
 * This file contains all the foundational type definitions used throughout
 * the pagination library. These types enable full type safety and IDE
 * autocompletion while maintaining a clean developer experience.
 */

import type { StringKeys } from './type-utils';

/**
 * Filter operations supported by the pagination library.
 *
 * Each operation maps to a SQL condition and has a corresponding suffix
 * for query parameter encoding (e.g., `createdAtGte` for >=).
 */
export type FilterOp =
  | 'contains' // String contains (wrapped with %)
  | 'endsWith' // String ends with (prefixed with %)
  | 'eq' // Equal to
  | 'gt' // Greater than
  | 'gte' // Greater than or equal to
  | 'ilike' // SQL ILIKE (case-insensitive, PostgreSQL)
  | 'in' // In array
  | 'isNotNull' // Is NOT NULL
  | 'isNull' // Is NULL
  | 'like' // SQL LIKE (case-sensitive)
  | 'lt' // Less than
  | 'lte' // Less than or equal to
  | 'neq' // Not equal to
  | 'notIn' // Not in array
  | 'startsWith'; // String starts with (suffixed with %)

/**
 * Mapping of filter operations to their query parameter suffixes.
 *
 * @example
 * FilterOpSuffix['gte'] = 'Gte'  // Query param: createdAtGte
 * FilterOpSuffix['in'] = 'In'    // Query param: statusIn
 */
export const FilterOpSuffix: Record<FilterOp, string> = {
  contains: 'Contains',
  endsWith: 'EndsWith',
  eq: 'Eq',
  gt: 'Gt',
  gte: 'Gte',
  ilike: 'ILike',
  in: 'In',
  isNotNull: 'IsNotNull',
  isNull: 'IsNull',
  like: 'Like',
  lt: 'Lt',
  lte: 'Lte',
  neq: 'Neq',
  notIn: 'NotIn',
  startsWith: 'StartsWith',
};

/**
 * Field data types supported by the pagination library.
 *
 * Used for value parsing, SQL binding, and Swagger documentation.
 */
export type FieldType =
  | 'boolean' // Boolean values
  | 'date' // Date/timestamp values
  | 'enum' // Enum/literal union types
  | 'number' // Numeric values (int, float, decimal)
  | 'string' // Text/varchar strings
  | 'uuid'; // UUID v4 strings

/**
 * Sort direction: ascending or descending.
 */
export type SortDir = 'asc' | 'desc';

/**
 * Cursor direction for pagination navigation.
 */
export type CursorDir = 'next' | 'prev';

/**
 * Specification for a sortable field.
 *
 * @template T - The TypeScript type of the field value
 */
export interface SortFieldSpec<T = unknown> {
  /** Field data type (used for cursor value serialization) */
  type: FieldType;

  /** Column expression in SQL (e.g., 'repo.createdAt' or 'metadata.size') */
  column: string;

  /**
   * Sentinel that NULLs in a nullable numeric column are coalesced to - applied
   * identically in the ORDER BY, the keyset seek predicate, and the extracted
   * cursor value. Keyset pagination compares the boundary value with SQL
   * operators, and any comparison against NULL yields NULL (never true), so a
   * NULL boundary would dead-end the page. Coalescing makes the column non-null
   * end-to-end. Pick a sentinel outside the real range (e.g. -1 for EPSS 0..1 or
   * CVSS 0..10) so empty rows sort to the bottom of a descending view.
   */
  coalesceNull?: number;

  /** Optional custom value parser (e.g., for transforming dates) */
  parse?: (value: unknown) => T;
}

/**
 * Specification for a filterable field.
 *
 * @template T - The TypeScript type of the field value
 */
export interface FilterFieldSpec<T = unknown> {
  /** Field data type (used for value parsing and validation) */
  type: FieldType;

  /** Column expression in SQL (e.g., 'repo.ignored' or 'user.email') */
  column: string;

  /** Allowed filter operations for this field */
  ops: readonly FilterOp[];

  /** Optional enum values (for validation and Swagger documentation) */
  enumValues?: readonly string[];

  /** Optional custom value parser */
  parse?: (value: unknown) => T;
}

/**
 * Sort value: a field key with direction.
 *
 * @template K - Union of available sort field keys
 *
 * @example
 * { key: 'createdAt', dir: 'desc' }
 * { key: 'ghName', dir: 'asc' }
 */
export interface SortValue<K extends string> {
  key: K;
  dir: SortDir;
}

/**
 * Complete pagination schema definition.
 *
 * This is the main configuration object that defines how pagination,
 * sorting, and filtering work for a specific endpoint.
 *
 * @template TDto - The DTO type being paginated
 */
export interface PaginationSchema<TDto> {
  /**
   * Unique scope identifier for this endpoint.
   *
   * Used in cursor signing to prevent cursor reuse across different endpoints.
   * Should include version for cursor format compatibility.
   *
   * @example 'repositories:list:v1'
   * @example 'users:search:v2'
   */
  scope: string;

  /**
   * Query builder alias for the entity.
   *
   * This is the alias used in TypeORM query builder methods.
   *
   * @example 'repo'
   * @example 'user'
   */
  alias: string;

  /**
   * Reference to the DTO class (for generating query DTO).
   *
   * Not used at runtime, but enables type inference.
   */
  entity: new () => TDto;

  /** Pagination configuration */
  pagination: {
    /** Default page size (used when limit not specified) */
    defaultLimit: number;

    /** Whether to include remaining count by default */
    includeRemainingDefault: boolean;

    /** Whether to include total count by default */
    includeTotalDefault: boolean;

    /** Maximum allowed page size (caps user-provided limit) */
    maxLimit: number;
  };

  /** Sorting configuration (optional - omit to disable sorting) */
  sorting?: {
    /** Default sort order (used when no sort specified) */
    defaults: ReadonlyArray<SortValue<StringKeys<TDto>>>;

    /**
     * Map of sortable field keys to their specifications.
     * Keys must be valid DTO field names. Provide any subset of DTO fields.
     * Autocomplete will suggest all available DTO fields.
     */
    keys: Partial<Record<StringKeys<TDto>, SortFieldSpec>>;

    /** Maximum number of sort fields allowed (excluding tie-breaker) */
    maxSorts: number;

    /** Tie-breaker field (ensures stable ordering) */
    tiebreaker: SortValue<StringKeys<TDto>>;
  };

  /** Filtering configuration (optional - omit to disable filtering) */
  filtering?: {
    /**
     * Hard filters: identity filters that typically return single items.
     *
     * Examples: id, email, username
     *
     * Keys must be valid DTO field names. Provide any subset of DTO fields.
     * Autocomplete will suggest all available DTO fields.
     *
     * When only hard filters are applied, pagination typically returns
     * a single item or empty result (no additional pages).
     */
    hard?: Partial<Record<StringKeys<TDto>, FilterFieldSpec>>;

    /**
     * Soft filters: refinement filters that filter result sets.
     *
     * Examples: createdAt ranges, status values, search terms
     *
     * Keys must be valid DTO field names. Provide any subset of DTO fields.
     * Autocomplete will suggest all available DTO fields.
     *
     * These filters refine the result set and can return multiple pages.
     */
    soft?: Partial<Record<StringKeys<TDto>, FilterFieldSpec>>;
  };
}

/**
 * Cursor payload structure (signed and encoded).
 *
 * This is the internal structure of a cursor before HMAC signing.
 * Clients never see this structure directly.
 */
export interface CursorPayload<K extends string> {
  /** Cursor version (for format evolution) */
  v: 1;

  /** Scope identifier (must match endpoint) */
  scope: string;

  /** Pagination direction */
  dir: CursorDir;

  /** Applied sort configuration */
  sort: ReadonlyArray<SortValue<K>>;

  /** Boundary values from the last/first item */
  values: Record<string, unknown>;

  /** Query hash (filters + sort configuration) */
  qh: string;

  /** Issued-at timestamp (Unix epoch) */
  iat: number;
}

/**
 * Standard cursor pagination response format.
 *
 * @template TDto - The DTO type of items in data array
 */
export interface CursorPaginationResponse<TDto> {
  /** Array of items for this page */
  data: TDto[];

  /** Pagination metadata */
  meta: {
    /** Actual number of items returned */
    count: number;

    /** Applied filters with their operations and values */
    filtersApplied: string[];

    /** Whether there are more items after this page */
    hasNext: boolean;

    /** Whether there are items before this page */
    hasPrev: boolean;

    /** Requested page size */
    limit: number;

    /** Opaque cursor for next page (if hasNext is true) */
    nextCursor?: string;

    /** Opaque cursor for previous page (if hasPrev is true) */
    prevCursor?: string;

    /** Remaining items from current cursor position (only present if includeRemaining was true) */
    remaining?: number;

    /** Applied sort configuration (normalized) */
    sortApplied: string[];

    /** Total item count (only present if includeTotal was true, always exact) */
    total?: number;
  };
}

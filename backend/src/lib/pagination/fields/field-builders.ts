/**
 * @fileoverview Field specification builders for pagination schemas
 *
 * Provides a convenient API for defining sortable and filterable fields
 * with compile-time type safety and runtime validation.
 */

import type { FilterFieldSpec, FilterOp, SortFieldSpec } from '../types/types';

/**
 * Creates a UUID field specification.
 *
 * @param ops - Allowed filter operations (for filterable fields)
 * @param column - SQL column expression (e.g., 'repo.id')
 * @returns Field specification
 *
 * @example
 * // Sortable only
 * field.uuid('repo.id')
 *
 * // Filterable with eq operation
 * field.uuid(['eq'], 'repo.id')
 */
function uuid(column: string): SortFieldSpec<string>;
function uuid(
  ops: readonly FilterOp[],
  column: string,
): FilterFieldSpec<string>;
function uuid(
  columnOrOps: readonly FilterOp[] | string,
  column?: string,
): FilterFieldSpec<string> | SortFieldSpec<string> {
  if (typeof columnOrOps === 'string') {
    return { column: columnOrOps, type: 'uuid' };
  }
  return { column: column!, ops: columnOrOps, type: 'uuid' };
}

/**
 * Creates a string field specification.
 *
 * @param ops - Allowed filter operations (for filterable fields)
 * @param column - SQL column expression (e.g., 'repo.ghName')
 * @returns Field specification
 *
 * @example
 * // Sortable only
 * field.string('repo.ghName')
 *
 * // Filterable with text search operations
 * field.string(['eq', 'like', 'ilike', 'contains'], 'repo.ghName')
 */
function string(column: string): SortFieldSpec<string>;
function string(
  ops: readonly FilterOp[],
  column: string,
): FilterFieldSpec<string>;
function string(
  columnOrOps: readonly FilterOp[] | string,
  column?: string,
): FilterFieldSpec<string> | SortFieldSpec<string> {
  if (typeof columnOrOps === 'string') {
    return { column: columnOrOps, type: 'string' };
  }
  return { column: column!, ops: columnOrOps, type: 'string' };
}

/**
 * Creates a boolean field specification.
 *
 * @param ops - Allowed filter operations (for filterable fields)
 * @param column - SQL column expression (e.g., 'repo.ignored')
 * @returns Field specification
 *
 * @example
 * // Sortable only
 * field.boolean('repo.ignored')
 *
 * // Filterable with eq operation
 * field.boolean(['eq'], 'repo.ignored')
 */
function boolean(column: string): SortFieldSpec<boolean>;
function boolean(
  ops: readonly FilterOp[],
  column: string,
): FilterFieldSpec<boolean>;
function boolean(
  columnOrOps: readonly FilterOp[] | string,
  column?: string,
): FilterFieldSpec<boolean> | SortFieldSpec<boolean> {
  if (typeof columnOrOps === 'string') {
    return { column: columnOrOps, type: 'boolean' };
  }
  return { column: column!, ops: columnOrOps, type: 'boolean' };
}

/**
 * Creates a number field specification.
 *
 * @param ops - Allowed filter operations (for filterable fields)
 * @param column - SQL column expression (e.g., 'metadata.size')
 * @returns Field specification
 *
 * @example
 * // Sortable only
 * field.number('metadata.size')
 *
 * // Filterable with comparison operations
 * field.number(['eq', 'gt', 'gte', 'lt', 'lte'], 'metadata.size')
 */
function number(column: string): SortFieldSpec<number>;
function number(
  ops: readonly FilterOp[],
  column: string,
): FilterFieldSpec<number>;
function number(
  columnOrOps: readonly FilterOp[] | string,
  column?: string,
): FilterFieldSpec<number> | SortFieldSpec<number> {
  if (typeof columnOrOps === 'string') {
    return { column: columnOrOps, type: 'number' };
  }
  return { column: column!, ops: columnOrOps, type: 'number' };
}

/**
 * Creates a date field specification.
 *
 * @param ops - Allowed filter operations (for filterable fields)
 * @param column - SQL column expression (e.g., 'repo.createdAt')
 * @returns Field specification with date parsing
 *
 * @example
 * // Sortable only
 * field.date('repo.createdAt')
 *
 * // Filterable with range operations
 * field.date(['eq', 'gt', 'gte', 'lt', 'lte'], 'repo.createdAt')
 */
function date(column: string): SortFieldSpec<Date>;
function date(ops: readonly FilterOp[], column: string): FilterFieldSpec<Date>;
function date(
  columnOrOps: readonly FilterOp[] | string,
  column?: string,
): FilterFieldSpec<Date> | SortFieldSpec<Date> {
  const parse = (v: unknown) => new Date(String(v));

  if (typeof columnOrOps === 'string') {
    return { column: columnOrOps, parse, type: 'date' };
  }
  return { column: column!, ops: columnOrOps, parse, type: 'date' };
}

/**
 * Creates an enum field specification.
 *
 * @param ops - Allowed filter operations (for filterable fields)
 * @param column - SQL column expression (e.g., 'repo.ignoreReason')
 * @param enumValues - Allowed enum values (for validation and Swagger docs)
 * @returns Field specification with enum validation
 *
 * @example
 * // Sortable only
 * field.enum('repo.status')
 *
 * // Filterable with enum values
 * field.enum(['eq', 'in', 'notIn'], 'repo.ignoreReason', ['ARCHIVED', 'PRIVATE', 'FORK'])
 */
function enumField(column: string): SortFieldSpec<string>;
function enumField(
  ops: readonly FilterOp[],
  column: string,
  enumValues: readonly string[],
): FilterFieldSpec<string>;
function enumField(
  columnOrOps: readonly FilterOp[] | string,
  column?: string,
  enumValues?: readonly string[],
): FilterFieldSpec<string> | SortFieldSpec<string> {
  if (typeof columnOrOps === 'string') {
    return { column: columnOrOps, type: 'enum' };
  }
  return {
    column: column!,
    enumValues: enumValues!,
    ops: columnOrOps,
    type: 'enum',
  };
}

/**
 * Field builder utilities for pagination schemas.
 *
 * Provides a typed, fluent API for defining sortable and filterable fields.
 *
 * @example
 * import { field } from '@/lib/pagination';
 *
 * const schema = definePaginationSchema({
 *   sorting: {
 *     keys: {
 *       createdAt: field.date('repo.createdAt'),
 *       ghName: field.string('repo.ghName'),
 *     },
 *   },
 *   filtering: {
 *     soft: {
 *       createdAt: field.date(['eq', 'gt', 'gte', 'lt', 'lte'], 'repo.createdAt'),
 *       ghName: field.string(['contains', 'startsWith'], 'repo.ghName'),
 *       ignored: field.boolean(['eq'], 'repo.ignored'),
 *     },
 *   },
 * });
 */
export const field = {
  boolean,
  date,
  enum: enumField,
  number,
  string,
  uuid,
} as const;

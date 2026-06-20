/**
 * @fileoverview Filter utilities for query building
 *
 * Handles filter parameter encoding, value parsing, and QueryBuilder application.
 */

import type { SelectQueryBuilder } from 'typeorm';
import type { FieldType, FilterFieldSpec, FilterOp } from '../types/types';

/**
 * Encodes a filter parameter name from filter type, field, and operation.
 *
 * @param filterType - Filter type ('hard' or 'soft')
 * @param field - Field key (e.g., 'id', 'createdAt')
 * @param op - Filter operation (e.g., 'eq', 'gte')
 * @returns Encoded parameter name in camelCase (e.g., 'hardIdEq', 'softGhCreatedAtGte')
 *
 * @example
 * encodeFilterParam('hard', 'id', 'eq') // 'hardIdEq'
 * encodeFilterParam('soft', 'createdAt', 'gte') // 'softCreatedAtGte'
 */
export function encodeFilterParam(
  filterType: 'hard' | 'soft',
  field: string,
  op: FilterOp,
): string {
  // Capitalize first letter of field
  const capitalizedField = field.charAt(0).toUpperCase() + field.slice(1);

  // Map operations to camelCase suffixes
  const opSuffixes: Record<FilterOp, string> = {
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

  return `${filterType}${capitalizedField}${opSuffixes[op]}`;
}

/**
 * Ensures a value is an array (handles framework inconsistencies).
 *
 * Query parameters can arrive as string or string[] depending on
 * how many values were provided. This normalizes to always return array.
 *
 * @param v - Raw value from query parameter
 * @returns Array of values
 *
 * @example
 * ensureArray('value') // ['value']
 * ensureArray(['a', 'b']) // ['a', 'b']
 * ensureArray(undefined) // []
 */
export function ensureArray(v: unknown): unknown[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : [v];
}

/**
 * Parses a filter value according to its field type.
 *
 * Converts string query parameters to appropriate JavaScript types
 * for SQL binding (dates, booleans, numbers).
 *
 * @param type - Field type
 * @param value - Raw value from query parameter
 * @returns Parsed value ready for SQL binding
 *
 * @example
 * parseFilterValue('date', '2024-01-09') // Date object
 * parseFilterValue('boolean', 'true') // true
 * parseFilterValue('number', '42') // 42
 */
export function parseFilterValue(type: FieldType, value: unknown): unknown {
  if (value === undefined || value === null) return undefined;

  switch (type) {
    case 'date':
      return new Date(String(value));

    case 'boolean':
      if (typeof value === 'boolean') return value;
      if (value === 'true') return true;
      if (value === 'false') return false;
      return Boolean(value);

    case 'number': {
      const n = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(n) ? n : undefined;
    }

    case 'uuid':
    case 'string':
    case 'enum':
    default:
      return String(value);
  }
}

/**
 * Applies a single filter operation to a QueryBuilder.
 *
 * @param qb - TypeORM QueryBuilder
 * @param expr - Column expression (e.g., 'repo.createdAt')
 * @param op - Filter operation
 * @param paramName - Unique parameter name for binding
 * @param value - Parsed value to bind
 *
 * @example
 * applyFilterOpToQb(qb, 'repo.createdAt', 'gte', 'f_createdAt_gte', new Date('2024-01-01'));
 * // Adds: WHERE repo.createdAt >= :f_createdAt_gte
 */
export function applyFilterOpToQb(
  qb: SelectQueryBuilder<any>,
  expr: string,
  op: FilterOp,
  paramName: string,
  value: unknown,
): void {
  switch (op) {
    case 'eq':
      qb.andWhere(`${expr} = :${paramName}`, { [paramName]: value });
      break;

    case 'neq':
      qb.andWhere(`${expr} <> :${paramName}`, { [paramName]: value });
      break;

    case 'gt':
      qb.andWhere(`${expr} > :${paramName}`, { [paramName]: value });
      break;

    case 'gte':
      qb.andWhere(`${expr} >= :${paramName}`, { [paramName]: value });
      break;

    case 'lt':
      qb.andWhere(`${expr} < :${paramName}`, { [paramName]: value });
      break;

    case 'lte':
      qb.andWhere(`${expr} <= :${paramName}`, { [paramName]: value });
      break;

    case 'in':
      qb.andWhere(`${expr} IN (:...${paramName})`, { [paramName]: value });
      break;

    case 'notIn':
      qb.andWhere(`${expr} NOT IN (:...${paramName})`, { [paramName]: value });
      break;

    case 'isNull':
      qb.andWhere(`${expr} IS NULL`);
      break;

    case 'isNotNull':
      qb.andWhere(`${expr} IS NOT NULL`);
      break;

    case 'like':
      qb.andWhere(`${expr} LIKE :${paramName}`, { [paramName]: value });
      break;

    case 'ilike':
      qb.andWhere(`${expr} ILIKE :${paramName}`, { [paramName]: value });
      break;

    case 'contains':
      qb.andWhere(`${expr} ILIKE :${paramName}`, {
        [paramName]: `%${value}%`,
      });
      break;

    case 'startsWith':
      qb.andWhere(`${expr} ILIKE :${paramName}`, {
        [paramName]: `${value}%`,
      });
      break;

    case 'endsWith':
      qb.andWhere(`${expr} ILIKE :${paramName}`, {
        [paramName]: `%${value}`,
      });
      break;

    default:
      // Exhaustive check - should never reach here with proper typing
      const _exhaustive: never = op;
      throw new Error(`Unsupported filter operation: ${_exhaustive}`);
  }
}

/**
 * Extracts and normalizes filters from a query DTO.
 *
 * Parses all filter parameters according to the field specifications,
 * returning a normalized representation suitable for:
 * - Query hash generation (cursor validation)
 * - QueryBuilder application
 *
 * @param hardFilterSpecs - Map of hard filterable fields
 * @param softFilterSpecs - Map of soft filterable fields
 * @param query - Query DTO instance
 * @returns Normalized filter representation
 *
 * @example
 * const filters = extractNormalizedFilters(
 *   { id: { type: 'uuid', column: 'repo.id', ops: ['eq'] } },
 *   { createdAt: { type: 'date', column: 'repo.createdAt', ops: ['gte', 'lte'] } },
 *   query
 * );
 * // Returns: { id: { eq: '...' }, createdAt: { gte: Date(...), lte: Date(...) } }
 */
export function extractNormalizedFilters(
  hardFilterSpecs: Record<string, FilterFieldSpec>,
  softFilterSpecs: Record<string, FilterFieldSpec>,
  query: Record<string, unknown>,
): Record<string, Record<string, unknown>> {
  const result: Record<string, Record<string, unknown>> = {};

  // Process hard filters
  for (const [field, spec] of Object.entries(hardFilterSpecs)) {
    const fieldFilters = extractFieldFilters('hard', field, spec, query);
    if (Object.keys(fieldFilters).length > 0) {
      result[field] = fieldFilters;
    }
  }

  // Process soft filters
  for (const [field, spec] of Object.entries(softFilterSpecs)) {
    const fieldFilters = extractFieldFilters('soft', field, spec, query);
    if (Object.keys(fieldFilters).length > 0) {
      result[field] = fieldFilters;
    }
  }

  return result;
}

/**
 * Extracts and normalizes filters for a single field from query parameters.
 *
 * Processes all operations defined for the field, parsing values according
 * to the field type (date, number, boolean, etc.).
 *
 * Special handling:
 * - isNull/isNotNull: boolean flags (true to apply)
 * - in/notIn: array values
 * - Other ops: scalar values
 *
 * @param filterType - Filter type ('hard' or 'soft')
 * @param field - Field name
 * @param spec - Field specification with type and allowed operations
 * @param query - Query parameters object
 * @returns Normalized filter operations for this field (empty if no filters)
 *
 * @example
 * const fieldFilters = extractFieldFilters(
 *   'soft',
 *   'createdAt',
 *   { type: 'date', ops: ['gte', 'lte'], column: 'repo.createdAt' },
 *   { softCreatedAtGte: '2024-01-01', softCreatedAtLte: '2024-12-31' }
 * );
 * // Returns: { gte: Date('2024-01-01'), lte: Date('2024-12-31') }
 */
function extractFieldFilters(
  filterType: 'hard' | 'soft',
  field: string,
  spec: FilterFieldSpec,
  query: Record<string, unknown>,
): Record<string, unknown> {
  const fieldFilters: Record<string, unknown> = {};

  for (const op of spec.ops) {
    const paramName = encodeFilterParam(filterType, field, op);
    const raw = query[paramName];

    if (raw === undefined) continue;

    // Special handling for isNull/isNotNull (boolean flags)
    if (op === 'isNull' || op === 'isNotNull') {
      const isTrue = raw === true || raw === 'true';
      if (isTrue) {
        fieldFilters[op] = true;
      }
      continue;
    }

    // Array operations (in, notIn)
    if (op === 'in' || op === 'notIn') {
      const arr = ensureArray(raw)
        .map((v) => parseFilterValue(spec.type, v))
        .filter((v) => v !== undefined);

      if (arr.length > 0) {
        fieldFilters[op] = arr;
      }
      continue;
    }

    // Scalar operations
    const parsed = parseFilterValue(spec.type, raw);
    if (parsed !== undefined) {
      fieldFilters[op] = parsed;
    }
  }

  return fieldFilters;
}

/**
 * Applies normalized filters to a QueryBuilder.

/**
 * Applies normalized filters to a QueryBuilder.
 *
 * @param qb - TypeORM QueryBuilder
 * @param filterSpecs - Map of filterable fields
 * @param normalizedFilters - Normalized filter representation
 * @param alias - Entity alias in QueryBuilder
 *
 * @example
 * const filters = extractNormalizedFilters(specs, query);
 * applyFiltersToQb(qb, specs, filters, 'repo');
 * // Applies all WHERE clauses to the QueryBuilder
 */
export function applyFiltersToQb(
  qb: SelectQueryBuilder<any>,
  filterSpecs: Record<string, FilterFieldSpec>,
  normalizedFilters: Record<string, Record<string, unknown>>,
  alias: string,
): void {
  for (const [field, fieldFilters] of Object.entries(normalizedFilters)) {
    const spec = filterSpecs[field];
    if (!spec) continue;

    for (const [op, value] of Object.entries(fieldFilters)) {
      const paramName = `f_${field}_${op}`;
      applyFilterOpToQb(qb, spec.column, op as FilterOp, paramName, value);
    }
  }
}

/**
 * Serializes normalized filters to a human-readable format.
 *
 * @param normalizedFilters - Normalized filter representation
 * @returns Array of filter strings in format 'field:operation:value'
 *
 * @example
 * serializeFilters({ ignored: { eq: false }, ghName: { contains: 'monitor' } })
 * // Returns: ['ignored:eq:false', 'ghName:contains:monitor']
 */
export function serializeFilters(
  normalizedFilters: Record<string, Record<string, unknown>>,
): string[] {
  const result: string[] = [];

  for (const [field, ops] of Object.entries(normalizedFilters)) {
    for (const [op, value] of Object.entries(ops)) {
      // Format value for display
      let displayValue: string;
      if (value === null || value === undefined) {
        displayValue = 'null';
      } else if (Array.isArray(value)) {
        displayValue = value.join(',');
      } else if (value instanceof Date) {
        displayValue = value.toISOString();
      } else if (typeof value === 'boolean') {
        displayValue = value.toString();
      } else {
        displayValue = String(value);
      }

      result.push(`${field}:${op}:${displayValue}`);
    }
  }

  return result.sort(); // Sort for consistent ordering
}

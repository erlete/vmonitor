/**
 * @fileoverview Pagination schema builder and query DTO factory
 *
 * Provides the main API for defining pagination schemas and automatically
 * generating fully-typed query DTOs with Swagger documentation.
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { encodeFilterParam } from '../filters/filter-utils';
import type {
  FilterFieldSpec,
  FilterOp,
  PaginationSchema,
} from '../types/types';

/**
 * Defines a pagination schema and generates a typed query DTO.
 *
 * This is the main entry point for creating paginated endpoints.
 * It takes a schema configuration and returns an object containing:
 * - The schema itself (for runtime use)
 * - A generated Query DTO class (for controller parameters)
 *
 * Sorting and filtering are optional. Omit them to disable those features.
 *
 * @param schema - Pagination schema configuration
 * @returns Object with schema and QueryDto class
 *
 * @example
 * // Full schema with sorting and filtering
 * export const repositorySchema = definePaginationSchema({
 *   scope: 'repositories:list:v1',
 *   alias: 'repo',
 *   entity: RepositoryDto,
 *   pagination: { defaultLimit: 50, maxLimit: 200, includeTotalDefault: false, includeRemainingDefault: false },
 *   sorting: { maxSorts: 3, keys: { ... }, defaults: [...], tiebreaker: { ... } },
 *   filtering: { hard: { ... }, soft: { ... } },
 * });
 *
 * // Schema without sorting
 * export const metadataSchema = definePaginationSchema({
 *   scope: 'metadata:list:v1',
 *   alias: 'metadata',
 *   entity: MetadataDto,
 *   pagination: { ... },
 *   filtering: { hard: { ... } },
 * });
 *
 * // Schema without filtering
 * export const logSchema = definePaginationSchema({
 *   scope: 'logs:list:v1',
 *   alias: 'log',
 *   entity: LogDto,
 *   pagination: { ... },
 *   sorting: { ... },
 * });
 */
export function definePaginationSchema<TDto>(schema: PaginationSchema<TDto>): {
  QueryDto: new () => Record<string, unknown>;
  schema: PaginationSchema<TDto>;
} {
  // Generate the Query DTO class dynamically
  const QueryDto = createQueryDtoClass(schema);

  return {
    QueryDto,
    schema,
  };
}

/**
 * Creates a query DTO class with Swagger decorators for a pagination schema.
 *
 * The generated class includes:
 * - Base pagination fields (cursor, limit, includeTotal)
 * - Sort field (with allowed values documented)
 * - Filter fields for each defined filter (with operations encoded as suffixes)
 *
 * @param schema - Pagination schema
 * @returns Query DTO class constructor
 */
function createQueryDtoClass<TDto>(
  schema: PaginationSchema<TDto>,
): new () => any {
  // Base class with cursor, limit, includeTotal
  class BaseQueryDto {
    @ApiPropertyOptional({
      description:
        'Opaque cursor for pagination. Use meta.nextCursor/prevCursor from response.',
      example: 'eyJ2IjoxLCJzY29wZSI6Ii4uLiJ9._...',
      type: String,
    })
    @IsOptional()
    @IsString()
    cursor?: string;

    @ApiPropertyOptional({
      default: schema.pagination.includeRemainingDefault,
      description:
        'Include remaining items count from current cursor (executes COUNT query). Default: ' +
        schema.pagination.includeRemainingDefault,
      type: Boolean,
    })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    includeRemaining?: boolean;

    @ApiPropertyOptional({
      default: schema.pagination.includeTotalDefault,
      description:
        'Include total count (executes COUNT query). Default: ' +
        schema.pagination.includeTotalDefault,
      type: Boolean,
    })
    @IsOptional()
    @Type(() => Boolean)
    @IsBoolean()
    includeTotal?: boolean;

    @ApiPropertyOptional({
      default: schema.pagination.defaultLimit,
      description: 'Maximum items per page.',
      maximum: schema.pagination.maxLimit,
      minimum: 1,
      type: Number,
    })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(schema.pagination.maxLimit)
    limit?: number;
  }

  // Add sort field (only if sorting is defined)
  if (schema.sorting) {
    const sortKeys = Object.keys(schema.sorting.keys);
    const sortExamples = sortKeys
      .slice(0, 3)
      .map((k) => [`${k}:asc`, `${k}:desc`])
      .flat();

    Object.defineProperty(BaseQueryDto.prototype, 'sort', {
      configurable: true,
      enumerable: true,
      value: undefined,
      writable: true,
    });

    ApiPropertyOptional({
      description: `Sort field(s). Format: "field:direction" or comma-separated "field1:dir1,field2:dir2". Available fields: ${sortKeys.join(', ')}`,
      example: sortExamples[0] || 'id:desc',
      examples: sortExamples.length > 0 ? sortExamples : undefined,
      type: String,
    })(BaseQueryDto.prototype, 'sort');

    IsOptional()(BaseQueryDto.prototype, 'sort');
    IsString()(BaseQueryDto.prototype, 'sort');
  }

  // Add hard filter fields (only if hard filters are defined)
  if (schema.filtering?.hard) {
    for (const [fieldKey, fieldSpec] of Object.entries(schema.filtering.hard)) {
      for (const op of (fieldSpec as FilterFieldSpec).ops) {
        const paramName = encodeFilterParam('hard', fieldKey, op);
        addFilterProperty(
          BaseQueryDto.prototype,
          paramName,
          fieldKey,
          fieldSpec as FilterFieldSpec,
          op,
          'hard',
        );
      }
    }
  }

  // Add soft filter fields (only if soft filters are defined)
  if (schema.filtering?.soft) {
    for (const [fieldKey, fieldSpec] of Object.entries(schema.filtering.soft)) {
      for (const op of (fieldSpec as FilterFieldSpec).ops) {
        const paramName = encodeFilterParam('soft', fieldKey, op);
        addFilterProperty(
          BaseQueryDto.prototype,
          paramName,
          fieldKey,
          fieldSpec as FilterFieldSpec,
          op,
          'soft',
        );
      }
    }
  }

  return BaseQueryDto;
}

/**
 * Adds a filter property to the query DTO prototype.
 *
 * Applies appropriate validators and Swagger decorators based on
 * field type and operation.
 *
 * @param prototype - DTO class prototype
 * @param paramName - Encoded parameter name (e.g., 'hard:id:eq', 'soft:createdAt:gte')
 * @param fieldKey - Original field key (e.g., 'id', 'createdAt')
 * @param spec - Field specification
 * @param op - Filter operation
 * @param filterType - Filter type ('hard' or 'soft')
 */
function addFilterProperty(
  prototype: any,
  paramName: string,
  fieldKey: string,
  spec: FilterFieldSpec,
  op: FilterOp,
  filterType: 'hard' | 'soft',
): void {
  // Define property
  Object.defineProperty(prototype, paramName, {
    configurable: true,
    enumerable: true,
    value: undefined,
    writable: true,
  });

  // Determine if operation expects array or scalar
  const isArrayOp = op === 'in' || op === 'notIn';
  const isBooleanOp = op === 'isNull' || op === 'isNotNull';

  // Build description
  let description = `[${filterType}] Filter: ${fieldKey} ${op}`;
  if (spec.enumValues) {
    description += `. Allowed values: ${spec.enumValues.join(', ')}`;
  }

  // Build example value
  let example: any;
  if (isBooleanOp) {
    example = true;
  } else if (isArrayOp) {
    if (spec.enumValues && spec.enumValues.length > 0) {
      example = [spec.enumValues[0], spec.enumValues[1] ?? spec.enumValues[0]];
    } else if (spec.type === 'string' || spec.type === 'uuid') {
      example = ['value1', 'value2'];
    } else if (spec.type === 'number') {
      example = [1, 2, 3];
    } else {
      example = [];
    }
  } else {
    // Scalar
    if (spec.enumValues && spec.enumValues.length > 0) {
      example = spec.enumValues[0];
    } else if (spec.type === 'date') {
      example = '2024-01-09T12:00:00Z';
    } else if (spec.type === 'boolean') {
      example = true;
    } else if (spec.type === 'number') {
      example = 42;
    } else {
      example = 'value';
    }
  }

  // Apply Swagger decorator
  if (isArrayOp) {
    ApiPropertyOptional({
      description,
      example,
      isArray: true,
      type: spec.type === 'number' ? Number : String,
    })(prototype, paramName);
  } else if (isBooleanOp) {
    ApiPropertyOptional({
      description,
      example: true,
      type: Boolean,
    })(prototype, paramName);
  } else {
    const swaggerType =
      spec.type === 'date'
        ? String
        : spec.type === 'number'
          ? Number
          : spec.type === 'boolean'
            ? Boolean
            : String;

    ApiPropertyOptional({
      description,
      enum: spec.enumValues as any,
      example,
      format:
        spec.type === 'date'
          ? 'date-time'
          : spec.type === 'uuid'
            ? 'uuid'
            : undefined,
      type: swaggerType,
    })(prototype, paramName);
  }

  // Apply validators
  IsOptional()(prototype, paramName);

  if (isArrayOp) {
    // Array validators
    if (spec.type === 'number') {
      Type(() => Number)(prototype, paramName);
    } else {
      Type(() => String)(prototype, paramName);
    }

    if (spec.enumValues) {
      // Validate each array element is in enum
      IsArray()(prototype, paramName);
      IsEnum(spec.enumValues, { each: true } as any)(prototype, paramName);
    } else {
      IsArray()(prototype, paramName);
    }
  } else if (isBooleanOp) {
    Type(() => Boolean)(prototype, paramName);
    IsBoolean()(prototype, paramName);
  } else {
    // Scalar validators
    if (spec.type === 'boolean') {
      Type(() => Boolean)(prototype, paramName);
      IsBoolean()(prototype, paramName);
    } else if (spec.type === 'number') {
      Type(() => Number)(prototype, paramName);
    } else if (spec.type === 'date') {
      IsString()(prototype, paramName);
    } else if (spec.enumValues) {
      IsString()(prototype, paramName);
      IsEnum(spec.enumValues as any)(prototype, paramName);
    } else {
      IsString()(prototype, paramName);
    }
  }
}

/**
 * @fileoverview Swagger decorators for cursor pagination
 *
 * Provides decorators that automatically document paginated endpoints
 * with standardized response schemas and query parameters.
 */

import type { Type } from '@nestjs/common';
import { applyDecorators } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiQuery,
  getSchemaPath,
} from '@nestjs/swagger';
import type { PaginationSchema } from '../types/types';

/**
 * Decorator for cursor-paginated response documentation.
 *
 * Automatically generates Swagger documentation for paginated endpoints
 * with the standard cursor pagination response format.
 *
 * @param dto - The DTO class for items in the data array
 * @param description - Optional custom description for the response
 *
 * @example
 * ```typescript
 * @Get()
 * @ApiCursorPaginatedResponse(RepositoryDto)
 * async list(@Query() query: InstanceType<typeof RepositoryQueryDto>) {
 *   // ...
 * }
 * ```
 */
export function ApiCursorPaginatedResponse<TDto extends Type<any>>(
  dto: TDto,
  description?: string,
) {
  return applyDecorators(
    ApiExtraModels(dto),
    ApiOkResponse({
      description:
        description || `Paginated list of ${dto.name} with navigation cursors`,
      schema: {
        properties: {
          data: {
            description: 'Array of items for this page',
            items: { $ref: getSchemaPath(dto) },
            type: 'array',
          },
          meta: {
            properties: {
              count: {
                description: 'Actual number of items returned',
                example: 50,
                type: 'number',
              },
              filtersApplied: {
                description: 'Applied filters with their operations and values',
                example: ['ignored:eq:false', 'ghName:contains:monitor'],
                items: { type: 'string' },
                type: 'array',
              },
              hasNext: {
                description: 'Whether there are more items after this page',
                example: true,
                type: 'boolean',
              },
              hasPrev: {
                description: 'Whether there are items before this page',
                example: false,
                type: 'boolean',
              },
              limit: {
                description: 'Requested page size',
                example: 50,
                type: 'number',
              },
              nextCursor: {
                description:
                  'Opaque HMAC-signed cursor for next page (only present if hasNext is true)',
                example:
                  'eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU',
                nullable: true,
                type: 'string',
              },
              prevCursor: {
                description:
                  'Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)',
                example: null,
                nullable: true,
                type: 'string',
              },
              remaining: {
                description:
                  'Remaining items from current cursor position (only present if includeRemaining=true)',
                example: 75,
                nullable: true,
                type: 'number',
              },
              sortApplied: {
                description: 'Applied sort configuration (normalized)',
                example: ['createdAt:desc', 'id:desc'],
                items: { type: 'string' },
                type: 'array',
              },
              total: {
                description:
                  'Total item count across all pages (only present if includeTotal=true, always exact)',
                example: 150,
                nullable: true,
                type: 'number',
              },
            },
            required: [
              'limit',
              'count',
              'hasNext',
              'hasPrev',
              'sortApplied',
              'filtersApplied',
            ],
            type: 'object',
          },
        },
        required: ['data', 'meta'],
        type: 'object',
      },
    }),
  );
}

/**
 * Decorator for cursor pagination query parameters documentation.
 *
 * Automatically generates Swagger documentation for all pagination query parameters
 * including limit, cursor, sort, filters, and includeTotal based on the schema definition.
 *
 * @param schema - The pagination schema containing sorting and filtering configuration
 *
 * @example
 * ```typescript
 * @Get()
 * @ApiCursorPaginationQuery(repositoryPaginationSchema.schema)
 * @ApiCursorPaginatedResponse(RepositoryDto)
 * async list(@Query() query: InstanceType<typeof RepositoryQueryDto>) {
 *   // ...
 * }
 * ```
 */
export function ApiCursorPaginationQuery(schema: PaginationSchema<any>) {
  const decorators: MethodDecorator[] = [];

  // Basic pagination parameters
  decorators.push(
    ApiQuery({
      description: `Page size (default: ${schema.pagination.defaultLimit}, max: ${schema.pagination.maxLimit})`,
      name: 'limit',
      required: false,
      type: Number,
    }),
  );

  decorators.push(
    ApiQuery({
      description:
        'Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response)',
      name: 'cursor',
      required: false,
      type: String,
    }),
  );

  decorators.push(
    ApiQuery({
      description: `Include total count in response (may impact performance, default: ${schema.pagination.includeTotalDefault})`,
      name: 'includeTotal',
      required: false,
      type: Boolean,
    }),
  );

  decorators.push(
    ApiQuery({
      description: `Include remaining items count from current cursor (may impact performance, default: ${schema.pagination.includeRemainingDefault})`,
      name: 'includeRemaining',
      required: false,
      type: Boolean,
    }),
  );

  // Sorting parameters
  const sortableFields = Object.keys(schema.sorting?.keys ?? {});

  // Generate all possible field:direction combinations for enum
  const sortOptions: string[] = [];
  for (const field of sortableFields) {
    sortOptions.push(`${field}:asc`, `${field}:desc`);
  }

  decorators.push(
    ApiQuery({
      description:
        `Sort by one or more field:direction combinations (select from dropdown). ` +
        `Can specify multiple times for multi-column sorting (max: ${schema.sorting?.maxSorts ?? 1}).`,
      enum: sortOptions,
      isArray: true,
      name: 'sort',
      required: false,
    }),
  );

  // Hard filter parameters
  if (schema.filtering?.hard) {
    for (const [fieldName, fieldDef] of Object.entries(schema.filtering.hard)) {
      if (!fieldDef) continue;
      const operations = fieldDef.ops;

      for (const op of operations) {
        const capitalizedField =
          fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
        const opSuffixes: Record<string, string> = {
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
        const paramName = `hard${capitalizedField}${opSuffixes[op] || op}`;

        decorators.push(
          ApiQuery({
            description: `[HARD] Filter ${fieldName} by ${op}`,
            name: paramName,
            required: false,
            type:
              fieldDef.type === 'uuid'
                ? String
                : fieldDef.type === 'number'
                  ? Number
                  : fieldDef.type === 'boolean'
                    ? Boolean
                    : fieldDef.type === 'date'
                      ? String
                      : String,
          }),
        );
      }
    }
  }

  // Soft filter parameters
  if (schema.filtering?.soft) {
    for (const [fieldName, fieldDef] of Object.entries(schema.filtering.soft)) {
      if (!fieldDef) continue;
      const operations = fieldDef.ops;

      for (const op of operations) {
        const capitalizedField =
          fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
        const opSuffixes: Record<string, string> = {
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
        const paramName = `soft${capitalizedField}${opSuffixes[op] || op}`;

        decorators.push(
          ApiQuery({
            description:
              `[SOFT] Filter ${fieldName} by ${op}` +
              (op === 'in' || op === 'notIn'
                ? ' (comma-separated values)'
                : '') +
              (op === 'like' ? ' (SQL LIKE with % wildcards)' : '') +
              (op === 'ilike' ? ' (case-insensitive LIKE)' : '') +
              (op === 'contains' ? ' (case-sensitive substring)' : ''),
            name: paramName,
            required: false,
            type:
              op === 'isNull' || op === 'isNotNull'
                ? Boolean
                : op === 'in' || op === 'notIn'
                  ? String
                  : fieldDef.type === 'number'
                    ? Number
                    : fieldDef.type === 'boolean'
                      ? Boolean
                      : String,
          }),
        );
      }
    }
  }

  return applyDecorators(...decorators);
}

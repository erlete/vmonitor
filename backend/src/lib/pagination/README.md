# Cursor Pagination Library

A production-ready, type-safe cursor pagination library for NestJS applications
with TypeORM. Features HMAC-signed cursors, flexible sorting/filtering, and full
TypeScript autocomplete support.

## Features

- **🔒 Secure Cursors**: HMAC-SHA256 signed cursors prevent tampering
- **📊 Flexible Sorting**: Multi-field sorting with tie-breaker support
- **🔍 Advanced Filtering**: Hard filters (identity) and soft filters
  (refinement)
- **🚀 Type-Safe**: Full TypeScript support with DTO key autocomplete
- **📖 Swagger Integration**: Automatic API documentation generation
- **⚡ Performance**: Efficient keyset pagination (no OFFSET)
- **🎯 Optional Everything**: Sort/filter keys are optional with full
  autocomplete

## Quick Start

### 1. Define Your DTO

```typescript
import { field } from '@/lib/pagination';

export class RepositoryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  ghName: string;

  @ApiProperty()
  createdAt: Date;
}
```

### 2. Create Pagination Schema

```typescript
import { definePaginationSchema } from '@/lib/pagination';

export const repositoryPaginationSchema = definePaginationSchema({
  scope: 'repositories:list:v1',
  alias: 'repo',
  entity: RepositoryDto,

  pagination: {
    defaultLimit: 20,
    maxLimit: 100,
    includeTotalDefault: false,
    includeRemainingDefault: false,
  },

  sorting: {
    maxSorts: 3,
    keys: {
      // Provide any subset of DTO fields - all keys are optional with autocomplete
      ghName: field('string', 'ghName'),
      createdAt: field('date', 'createdAt'),
    },
    defaults: [{ key: 'createdAt', dir: 'desc' }],
    tiebreaker: { key: 'id', dir: 'asc' },
  },

  filtering: {
    hard: {
      // Optional - provide any subset of DTO fields
      id: field('uuid', 'id').withOps(['eq']),
    },
    soft: {
      // Optional - provide any subset of DTO fields
      ghName: field('string', 'ghName').withOps(['contains', 'startsWith']),
      createdAt: field('date', 'createdAt').withOps(['gte', 'lte']),
    },
  },
});

export type RepositoryQueryDto = ReturnType<
  typeof repositoryPaginationSchema.buildQueryDto
>;
```

### 3. Use in Controller

```typescript
import {
  ApiCursorPaginatedResponse,
  ApiCursorPaginationQuery,
  executeCursorQuery,
} from '@/lib/pagination';

@Controller('repositories')
export class RepositoryController {
  @Get()
  @ApiCursorPaginationQuery(repositoryPaginationSchema)
  @ApiCursorPaginatedResponse(RepositoryDto)
  async list(@Query() query: RepositoryQueryDto) {
    const qb = this.repo.createQueryBuilder('repo');
    return executeCursorQuery(repositoryPaginationSchema, qb, query);
  }
}
```

## Core Concepts

### Filter Format

Filters use camelCase format: `{type}{FieldName}{Operation}`

```
hardIdEq=123                  # Hard filter, id field, equals
softGhNameContains=awesome    # Soft filter, ghName field, contains
softCreatedAtGte=2024-01-01   # Soft filter, createdAt >= date
```

### Supported Operations

- **Comparison**: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`
- **Array**: `in`, `notIn`
- **Null**: `isNull`, `isNotNull`
- **String**: `like`, `ilike`, `contains`, `startsWith`, `endsWith`

### Response Format

```json
{
  "data": [...],
  "meta": {
    "limit": 20,
    "count": 15,
    "hasNext": true,
    "hasPrev": false,
    "nextCursor": "eyJ2IjoxLCJz...",
    "sortApplied": ["createdAt:desc", "id:asc"],
    "filtersApplied": ["soft:ghName:contains=awesome"],
    "total": 150,        // Optional: if includeTotal=true
    "remaining": 135     // Optional: if includeRemaining=true
  }
}
```

## API Reference

### `definePaginationSchema<TDto>(options)`

Creates a pagination schema.

**Key Options:**

- `scope`: Unique identifier (include version)
- `alias`: TypeORM query builder alias
- `entity`: DTO class
- `pagination`: Limits and defaults
- `sorting` (optional): Sort configuration with optional key subsets
- `filtering` (optional): Filter configuration with optional hard/soft key
  subsets

### `field(type, column)`

Creates a field specification.

```typescript
field('string', 'ghName'); // Sortable only
field('string', 'ghName').withOps(['contains']); // With filtering
field('enum', 'status').withEnum(['active']).withOps(['eq']); // Enum with validation
```

### `executeCursorQuery(schema, queryBuilder, query)`

Executes paginated query.

### Swagger Decorators

- `@ApiCursorPaginationQuery(schema)`: Documents query parameters
- `@ApiCursorPaginatedResponse(DtoClass)`: Documents response format

## Advanced Usage

### Optional Keys with Autocomplete

All `sorting.keys`, `filtering.hard`, and `filtering.soft` accept
`Partial<Record<StringKeys<TDto>, ...>>`, meaning:

- You can provide **any subset** of DTO fields
- TypeScript autocomplete suggests **all available** DTO fields
- No need to define keys you don't need

```typescript
sorting: {
  keys: {
    // Only define the fields you want to be sortable
    // Autocomplete will suggest all DTO fields
    createdAt: field('date', 'createdAt'),
    // That's it! Other fields aren't sortable.
  },
}
```

### Complex Queries

```typescript
// Multi-field sort
GET /repos?sort=status:asc&sort=createdAt:desc

// Combined filters
GET /repos?softStatusIn=active,pending&softCreatedAtGte=2024-01-01

// With counts
GET /repos?includeTotal=true&includeRemaining=true
```

## Troubleshooting

### Common Issues

1. **No Autocomplete for Keys:**
   - Ensure DTO properties are properly typed
   - Check TypeScript version (4.7+)

2. **Filter Not Working:**
   - Verify operation is in `.withOps([...])`
   - Check column name matches database
   - Use correct camelCase format

3. **Performance:**
   - Add indexes on sortable/filterable columns
   - Use composite indexes for multi-field sorts
   - Consider caching total counts

4. **Cursor Errors:**
   - "Invalid signature": Check `PAGINATION_CURSOR_SECRET`
   - "Scope mismatch": Cursor from wrong endpoint
   - "Query mismatch": Filters/sorts changed since cursor creation

## Architecture

- **Secure**: HMAC-SHA256 signed cursors
- **Efficient**: Keyset pagination (no OFFSET)
- **Flexible**: Optional sorting/filtering per DTO field
- **Type-Safe**: Full TypeScript support with key autocomplete

## Files

- `types.ts` - Core type definitions
- `schema-builder.ts` - Schema API
- `field-builders.ts` - Field builder API
- `query-executor.ts` - Query execution
- `cursor-utils.ts` - Cursor encoding/decoding
- `filter-utils.ts` - Filter logic
- `sort-utils.ts` - Sort logic
- `swagger-decorators.ts` - Swagger integration
- `errors.ts` - Error classes

For detailed documentation, see individual file comments.

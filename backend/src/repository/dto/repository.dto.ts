import { definePaginationSchema, field } from '@/lib/pagination';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Repository data transfer object.
 *
 * Contains core repository information with pagination support.
 */
export class RepositoryDto {
  /**
   * Internal UUID identifier.
   */
  @ApiProperty({
    description: 'Internal UUID identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
    type: 'string',
  })
  id: string;

  /**
   * GitHub repository numeric ID.
   */
  @ApiProperty({
    description:
      'GitHub repository numeric ID (stored as string for int64 safety)',
    example: '12345678',
    type: 'string',
  })
  ghId: string;

  /**
   * GitHub repository name (without owner).
   */
  @ApiProperty({
    description: 'Repository name on GitHub',
    example: 'my-awesome-project',
    type: 'string',
  })
  ghName: string;

  /**
   * GitHub full repository name (includes owner).
   */
  @ApiProperty({
    description: 'Full repository name including owner',
    example: 'organization/my-awesome-project',
    type: 'string',
  })
  ghFullName: string;

  /**
   * Whether the repository is ignored.
   */
  @ApiProperty({
    description: 'Whether the repository is excluded from operations',
    example: false,
    type: 'boolean',
  })
  ignored: boolean;

  /**
   * Reason for ignoring the repository.
   */
  @ApiPropertyOptional({
    description: 'Reason why the repository is ignored',
    enum: ['archived', 'fork', 'private', 'manual', 'other'],
    example: 'archived',
    nullable: true,
    type: 'string',
  })
  ignoreReason: null | string;

  /**
   * FK to the owning GitHub Account.
   */
  @ApiProperty({
    description: 'UUID of the owning GitHub account',
    example: '660e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
    type: 'string',
  })
  accountId: string;

  /**
   * GitHub repository creation date.
   */
  @ApiPropertyOptional({
    description: 'When the repository was created on GitHub',
    example: '2023-01-15T10:30:00Z',
    format: 'date-time',
    nullable: true,
    type: 'string',
  })
  ghCreatedAt: Date | null;

  /**
   * GitHub repository last update date.
   */
  @ApiPropertyOptional({
    description: 'When the repository was last updated on GitHub',
    example: '2024-03-20T14:45:30Z',
    format: 'date-time',
    nullable: true,
    type: 'string',
  })
  ghUpdatedAt: Date | null;

  /**
   * GitHub repository last push date.
   */
  @ApiPropertyOptional({
    description: 'When the last push occurred on GitHub',
    example: '2024-03-22T09:15:00Z',
    format: 'date-time',
    nullable: true,
    type: 'string',
  })
  ghPushedAt: Date | null;

  /**
   * Soft-deletion timestamp.
   */
  @ApiPropertyOptional({
    description: 'When the repository was soft-deleted',
    example: null,
    format: 'date-time',
    nullable: true,
    type: 'string',
  })
  deletedAt: Date | null;
}

/**
 * Pagination schema for repositories.
 *
 * Defines sortable and filterable fields for repository queries.
 *
 * **Sortable Fields:**
 * - `id`: Internal UUID
 * - `ghId`: GitHub repository ID
 * - `ghName`: Repository name
 * - `ghCreatedAt`: GitHub creation date
 * - `ghUpdatedAt`: GitHub update date
 * - `ghPushedAt`: GitHub last push date
 *
 * **Hard Filters** (return single item):
 * - `id`: UUID equality (`eq`)
 * - `ghId`: GitHub ID equality (`eq`)
 *
 * **Soft Filters** (refine search):
 * - `ghName`: Text search (`eq`, `neq`, `like`, `ilike`, `contains`, `startsWith`, `endsWith`)
 * - `ghFullName`: Full name search (`eq`, `neq`, `like`, `ilike`, `contains`, `startsWith`, `endsWith`)
 * - `ignored`: Boolean filter (`eq`)
 * - `accountId`: Account UUID filter (`eq`, `in`)
 * - `ghCreatedAt`: Date range (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`)
 * - `ghUpdatedAt`: Date range (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`)
 * - `ghPushedAt`: Date range (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`)
 * - `deletedAt`: Soft-delete filter (`isNull`, `isNotNull`, date range operations)
 */
export const repositoryPaginationSchema = definePaginationSchema({
  alias: 'repository',
  entity: RepositoryDto,
  scope: 'repositories:list:v1',

  pagination: {
    defaultLimit: 4,
    includeRemainingDefault: false,
    includeTotalDefault: true,
    maxLimit: 200,
  },

  sorting: {
    defaults: [{ dir: 'desc', key: 'ghCreatedAt' }],
    keys: {
      ghCreatedAt: field.date('repository.gh_created_at'),
      ghName: field.string('repository.gh_name'),
      ghPushedAt: field.date('repository.gh_pushed_at'),
      ghUpdatedAt: field.date('repository.gh_updated_at'),
      id: field.uuid('repository.id'),
      ignored: field.uuid('repository.ignored'),
    },
    maxSorts: 5,
    tiebreaker: { dir: 'desc', key: 'id' },
  },

  filtering: {
    hard: {
      accountId: field.uuid(['eq', 'in'], 'repository.account_id'),
      ghId: field.string(['eq'], 'repository.gh_id'),
      id: field.uuid(['eq'], 'repository.id'),
    },
    soft: {
      deletedAt: field.date(
        ['isNull', 'isNotNull', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository.deleted_at',
      ),
      ghCreatedAt: field.date(
        ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository.gh_created_at',
      ),
      ghFullName: field.string(
        ['eq', 'neq', 'like', 'ilike', 'contains', 'startsWith', 'endsWith'],
        'repository.gh_full_name',
      ),
      ghName: field.string(
        ['eq', 'neq', 'like', 'ilike', 'contains', 'startsWith', 'endsWith'],
        'repository.gh_name',
      ),
      ghPushedAt: field.date(
        ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository.gh_pushed_at',
      ),
      ghUpdatedAt: field.date(
        ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository.gh_updated_at',
      ),
      ignored: field.boolean(['eq'], 'repository.ignored'),
    },
  },
});

/**
 * Query DTO for paginated repository listing.
 *
 * Generated by pagination schema with full type safety and Swagger documentation.
 */
export const RepositoryQueryDto = repositoryPaginationSchema.QueryDto;

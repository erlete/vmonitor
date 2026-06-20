import { definePaginationSchema, field } from '@/lib/pagination';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Repository branch data transfer object.
 *
 * Contains core branch information with pagination support.
 */
export class RepositoryBranchDto {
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
   * Repository FK.
   */
  @ApiProperty({
    description: 'UUID of the owning repository',
    example: '660e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
    type: 'string',
  })
  repositoryId: string;

  /**
   * Branch short name.
   */
  @ApiProperty({
    description: 'Branch short name (e.g., main, feature/x)',
    example: 'main',
    type: 'string',
  })
  name: string;

  /**
   * Branch full ref.
   */
  @ApiProperty({
    description: 'Branch full ref (e.g., refs/heads/main)',
    example: 'refs/heads/main',
    type: 'string',
  })
  fullRef: string;

  /**
   * Branch head commit SHA.
   */
  @ApiPropertyOptional({
    description: 'Current HEAD commit SHA',
    example: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0',
    nullable: true,
    type: 'string',
  })
  headSha: null | string;

  /**
   * Whether this is the default branch.
   */
  @ApiProperty({
    description: "Whether this is the repository's default branch",
    example: true,
    type: 'boolean',
  })
  isDefault: boolean;

  /**
   * Last time this branch was observed.
   */
  @ApiProperty({
    description: 'Last observation timestamp (webhook or reconciliation)',
    example: '2024-03-22T09:15:00Z',
    format: 'date-time',
    type: 'string',
  })
  lastSeenAt: Date;

  /**
   * Timestamp of row creation.
   */
  @ApiProperty({
    description: 'When the branch record was created',
    example: '2024-01-15T10:30:00Z',
    format: 'date-time',
    type: 'string',
  })
  createdAt: Date;

  /**
   * Timestamp of row update.
   */
  @ApiProperty({
    description: 'When the branch record was last updated',
    example: '2024-03-20T14:45:30Z',
    format: 'date-time',
    type: 'string',
  })
  updatedAt: Date;

  /**
   * Soft-delete timestamp.
   */
  @ApiPropertyOptional({
    description: 'When the branch was soft-deleted (null if active)',
    example: null,
    format: 'date-time',
    nullable: true,
    type: 'string',
  })
  deletedAt: Date | null;
}

/**
 * Pagination schema for repository branches.
 *
 * Defines sortable and filterable fields for branch queries.
 *
 * **Sortable Fields:**
 * - `id`: Internal UUID
 * - `name`: Branch short name
 * - `lastSeenAt`: Last observation timestamp
 * - `createdAt`: Branch creation date
 * - `updatedAt`: Branch update date
 *
 * **Hard Filters** (return single item):
 * - `id`: UUID equality (`eq`)
 * - `repositoryId`: Repository UUID equality (`eq`) - typically used to list branches for a specific repo
 *
 * **Soft Filters** (refine search):
 * - `name`: Branch name search (`eq`, `neq`, `like`, `ilike`, `contains`, `startsWith`, `endsWith`)
 * - `fullRef`: Full ref search (`eq`, `neq`, `like`, `ilike`, `contains`, `startsWith`, `endsWith`)
 * - `isDefault`: Default branch filter (`eq`)
 * - `headSha`: Commit SHA filter (`eq`, `isNull`, `isNotNull`)
 * - `lastSeenAt`: Date range (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`)
 * - `createdAt`: Date range (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`)
 * - `updatedAt`: Date range (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`)
 * - `deletedAt`: Soft-delete filter (`isNull`, `isNotNull`, date range operations)
 */
export const repositoryBranchPaginationSchema = definePaginationSchema({
  alias: 'repository_branch',
  entity: RepositoryBranchDto,
  scope: 'repository-branches:list:v1',

  pagination: {
    defaultLimit: 50,
    includeRemainingDefault: false,
    includeTotalDefault: false,
    maxLimit: 200,
  },

  sorting: {
    defaults: [{ dir: 'desc', key: 'lastSeenAt' }],
    keys: {
      createdAt: field.date('repository_branch.created_at'),
      id: field.uuid('repository_branch.id'),
      lastSeenAt: field.date('repository_branch.last_seen_at'),
      name: field.string('repository_branch.name'),
      updatedAt: field.date('repository_branch.updated_at'),
    },
    maxSorts: 3,
    tiebreaker: { dir: 'desc', key: 'id' },
  },

  filtering: {
    hard: {
      id: field.uuid(['eq'], 'repository_branch.id'),
      repositoryId: field.uuid(['eq'], 'repository_branch.repository_id'),
    },
    soft: {
      createdAt: field.date(
        ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository_branch.created_at',
      ),
      deletedAt: field.date(
        ['isNull', 'isNotNull', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository_branch.deleted_at',
      ),
      fullRef: field.string(
        ['eq', 'neq', 'like', 'ilike', 'contains', 'startsWith', 'endsWith'],
        'repository_branch.full_ref',
      ),
      headSha: field.string(
        ['eq', 'isNull', 'isNotNull'],
        'repository_branch.head_sha',
      ),
      isDefault: field.boolean(['eq'], 'repository_branch.is_default'),
      lastSeenAt: field.date(
        ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository_branch.last_seen_at',
      ),
      name: field.string(
        ['eq', 'neq', 'like', 'ilike', 'contains', 'startsWith', 'endsWith'],
        'repository_branch.name',
      ),
      updatedAt: field.date(
        ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
        'repository_branch.updated_at',
      ),
    },
  },
});

/**
 * Query DTO for paginated repository branch listing.
 *
 * Generated by pagination schema with full type safety and Swagger documentation.
 */
export const RepositoryBranchQueryDto =
  repositoryBranchPaginationSchema.QueryDto;

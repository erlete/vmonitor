import {
  ApiCursorPaginatedResponse,
  ApiCursorPaginationQuery,
  executeCursorQuery,
} from '@/lib/pagination';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RepositoryBranchDto,
  repositoryBranchPaginationSchema,
  RepositoryBranchQueryDto,
} from '../dto/repository-branch.dto';
import {
  RepositoryMetadataDto,
  repositoryMetadataPaginationSchema,
  RepositoryMetadataQueryDto,
} from '../dto/repository-metadata.dto';
import {
  RepositoryDto,
  repositoryPaginationSchema,
  RepositoryQueryDto,
} from '../dto/repository.dto';
import { RepositoryEntity } from '../entities/repository.entity';
import { RepositoryService } from '../services/repository.service';

/**
 * Controller for repository operations.
 *
 * Provides cursor-based paginated endpoints for repositories, branches, and metadata.
 */
@ApiTags('repositories')
@Controller('repositories')
export class RepositoryController {
  constructor(private readonly repositoryService: RepositoryService) {}

  /**
   * List repositories with cursor pagination.
   *
   * Supports sorting by: id, ghId, ghName, ghCreatedAt, ghUpdatedAt, ghPushedAt
   * Supports filtering by: id, ghId, ghName, ghFullName, ignored, accountId, dates, deletedAt
   *
   * @example
   * GET /repositories?sort=ghCreatedAt:desc&ignored=false&limit=20
   * GET /repositories?ghName__contains=monitor&sort=ghName:asc
   * GET /repositories?accountId=<uuid>&ghCreatedAt__gte=2024-01-01&includeTotal=true
   */
  @Get()
  @ApiOperation({
    description:
      'Retrieve a cursor-paginated list of repositories with flexible sorting and filtering. ' +
      'Supports filtering by repository properties, date ranges, and soft-delete status. ' +
      'Returns HMAC-signed cursors for secure forward/backward navigation.',
    summary: 'List repositories',
  })
  @ApiCursorPaginationQuery(repositoryPaginationSchema.schema)
  @ApiCursorPaginatedResponse(RepositoryDto)
  async listRepositories(
    @Query() query: InstanceType<typeof RepositoryQueryDto>,
  ) {
    // Get secret from environment
    const secret = process.env.PAGINATION_CURSOR_SECRET;
    if (!secret) {
      throw new Error(
        'PAGINATION_CURSOR_SECRET environment variable is required for cursor pagination',
      );
    }

    // Get query builder from service
    const qb = this.repositoryService.createRepositoryQueryBuilder();

    // Execute cursor query with pagination library
    const result = await executeCursorQuery({
      query: query,
      queryBuilder: qb,
      schema: repositoryPaginationSchema.schema,
      secret,
      transform: (entity: RepositoryEntity): RepositoryDto => ({
        accountId: entity.accountId,
        deletedAt: entity.deletedAt,
        ghCreatedAt: entity.ghCreatedAt,
        ghFullName: entity.ghFullName,
        ghId: entity.ghId,
        ghName: entity.ghName,
        ghPushedAt: entity.ghPushedAt,
        ghUpdatedAt: entity.ghUpdatedAt,
        id: entity.id,
        ignored: entity.ignored,
        ignoreReason: entity.ignoreReason,
      }),
    });

    return result;
  }

  /**
   * List repository branches with cursor pagination.
   *
   * Supports sorting by: id, name, lastSeenAt, createdAt, updatedAt
   * Supports filtering by: id, repositoryId, name, fullRef, isDefault, headSha, dates, deletedAt
   *
   * @example
   * GET /repositories/branches?repositoryId=<uuid>&deletedAt__isNull=true
   * GET /repositories/branches?name__contains=feature&sort=lastSeenAt:desc
   * GET /repositories/branches?isDefault=true&sort=name:asc
   */
  @Get('branches')
  @ApiOperation({
    description:
      'Retrieve a cursor-paginated list of repository branches with flexible sorting and filtering. ' +
      'Typically filtered by repositoryId to get branches for a specific repository. ' +
      'Supports filtering by branch name, default status, and soft-delete status.',
    summary: 'List repository branches',
  })
  @ApiCursorPaginationQuery(repositoryBranchPaginationSchema.schema)
  @ApiCursorPaginatedResponse(RepositoryBranchDto)
  async listBranches(
    @Query() query: InstanceType<typeof RepositoryBranchQueryDto>,
  ) {
    // Get secret from environment
    const secret = process.env.PAGINATION_CURSOR_SECRET;
    if (!secret) {
      throw new Error(
        'PAGINATION_CURSOR_SECRET environment variable is required for cursor pagination',
      );
    }

    // Get query builder from service
    const qb = this.repositoryService.createBranchQueryBuilder();

    // Execute cursor query with pagination library
    const result = await executeCursorQuery({
      query: query as unknown as Record<string, unknown>,
      queryBuilder: qb,
      schema: repositoryBranchPaginationSchema.schema,
      secret,
      transform: (entity): RepositoryBranchDto => ({
        createdAt: entity.createdAt,
        deletedAt: entity.deletedAt,
        fullRef: entity.fullRef,
        headSha: entity.headSha,
        id: entity.id,
        isDefault: entity.isDefault,
        lastSeenAt: entity.lastSeenAt,
        name: entity.name,
        repositoryId: entity.repositoryId,
        updatedAt: entity.updatedAt,
      }),
    });

    return result;
  }

  /**
   * List repository metadata with cursor pagination.
   *
   * Supports sorting by: repositoryId
   * Supports filtering by: repositoryId (typically used to get metadata for specific repo)
   *
   * @example
   * GET /repositories/metadata?repositoryId=<uuid>
   */
  @Get('metadata')
  @ApiOperation({
    description:
      'Retrieve a cursor-paginated list of repository metadata records. ' +
      'Each record contains the raw GitHub API payload for a repository. ' +
      'Typically queried by repositoryId to get metadata for specific repositories.',
    summary: 'List repository metadata',
  })
  @ApiCursorPaginationQuery(repositoryMetadataPaginationSchema.schema)
  @ApiCursorPaginatedResponse(RepositoryMetadataDto)
  async listMetadata(
    @Query() query: InstanceType<typeof RepositoryMetadataQueryDto>,
  ) {
    // Get secret from environment
    const secret = process.env.PAGINATION_CURSOR_SECRET;
    if (!secret) {
      throw new Error(
        'PAGINATION_CURSOR_SECRET environment variable is required for cursor pagination',
      );
    }

    // Get query builder from service
    const qb = this.repositoryService.createMetadataQueryBuilder();

    // Execute cursor query with pagination library
    const result = await executeCursorQuery({
      query: query as unknown as Record<string, unknown>,
      queryBuilder: qb,
      schema: repositoryMetadataPaginationSchema.schema,
      secret,
      transform: (entity): RepositoryMetadataDto => ({
        payload: entity.payload as Record<string, unknown>,
        repositoryId: entity.repositoryId,
      }),
    });

    return result;
  }
}

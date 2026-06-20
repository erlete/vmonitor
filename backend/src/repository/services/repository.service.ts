import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  In,
  IsNull,
  SelectQueryBuilder,
  Repository as TRepository,
} from 'typeorm';
import {
  BulkUpdateRepositoryDto,
  UpdateRepositoryDto,
} from '../dto/update-repository.dto';
import { RepositoryBranchEntity } from '../entities/repository-branch.entity';
import { RepositoryMetadataEntity } from '../entities/repository-metadata.entity';
import { RepositoryEntity } from '../entities/repository.entity';
import { RepositoryIgnoreChangeReason } from '../enums/repository-ignore-change-reason.enum';

/**
 * Service for managing repositories.
 *
 * Provides methods to retrieve and list repositories with cursor pagination support.
 */
@Injectable()
export class RepositoryService {
  constructor(
    @InjectRepository(RepositoryEntity)
    private readonly repositoryRepo: TRepository<RepositoryEntity>,
    @InjectRepository(RepositoryBranchEntity)
    private readonly branchRepo: TRepository<RepositoryBranchEntity>,
    @InjectRepository(RepositoryMetadataEntity)
    private readonly metadataRepo: TRepository<RepositoryMetadataEntity>,
  ) {}

  // region Query Builders

  /**
   * Creates a QueryBuilder for paginated repository listing.
   *
   * This method is used by the pagination library to build cursor-based queries.
   *
   * @returns {SelectQueryBuilder<RepositoryEntity>} Query builder for repositories.
   */
  createRepositoryQueryBuilder(): SelectQueryBuilder<RepositoryEntity> {
    return this.repositoryRepo.createQueryBuilder('repository');
  }

  /**
   * Creates a QueryBuilder for paginated branch listing.
   *
   * This method is used by the pagination library to build cursor-based queries.
   *
   * @returns {SelectQueryBuilder<RepositoryBranchEntity>} Query builder for branches.
   */
  createBranchQueryBuilder(): SelectQueryBuilder<RepositoryBranchEntity> {
    return this.branchRepo.createQueryBuilder('repository_branch');
  }

  /**
   * Creates a QueryBuilder for paginated metadata listing.
   *
   * This method is used by the pagination library to build cursor-based queries.
   *
   * @returns {SelectQueryBuilder<RepositoryMetadataEntity>} Query builder for metadata.
   */
  createMetadataQueryBuilder(): SelectQueryBuilder<RepositoryMetadataEntity> {
    return this.metadataRepo.createQueryBuilder('repository_metadata');
  }

  // region Get

  /**
   * Retrieves a short representation of a repository by its ID.
   *
   * @param {string} id - The ID of the repository to retrieve.
   * @returns {Promise<RepositoryEntity>} The repository entity.
   */
  async getShort(id: string): Promise<RepositoryEntity> {
    const repo = await this.repositoryRepo.findOne({ where: { id } });
    if (!repo) throw new NotFoundException('Repository not found');
    return repo;
  }

  /**
   * Retrieves a repository by its ID.
   *
   * @param {string} id - The ID of the repository to retrieve.
   * @returns {Promise<RepositoryEntity>} The repository entity.
   */
  async getOne(id: string): Promise<RepositoryEntity> {
    const repo = await this.repositoryRepo.findOne({ where: { id } });
    if (!repo) throw new NotFoundException('Repository not found');
    return repo;
  }

  /**
   * Retrieves multiple repositories based on filter criteria.
   *
   * @param {string} id - The ID of the repository to retrieve.
   * @returns {Promise<RepositoryEntity>} The repository entity.
   */
  async getMany(id: string): Promise<RepositoryEntity> {
    const repo = await this.repositoryRepo.findOne({ where: { id } });
    if (!repo) throw new NotFoundException('Repository not found');
    return repo;
  }

  /**
   * Retrieves a detailed representation of a repository by its ID, including metadata.
   *
   * @param {string} id - The ID of the repository to retrieve.
   * @returns {Promise<RepositoryEntity>} The repository entity with metadata relations.
   * @throws {NotFoundException} If the repository or its metadata is not found.
   */
  async getLong(id: string): Promise<RepositoryEntity> {
    const repo = await this.repositoryRepo.findOne({
      relations: { metadata: true } as any,
      where: { id },
    });

    if (!repo) throw new NotFoundException('Repository not found');
    if (!repo.metadata)
      throw new NotFoundException('Repository metadata not found (sync first)');

    return repo;
  }

  // region List

  /**
   * Creates a QueryBuilder for listing repositories.
   *
   * This method is designed for cursor-based pagination.
   * Use this in the controller with runCursorPaging.
   *
   * @returns {SelectQueryBuilder<RepositoryEntity>} Query builder for repositories.
   */
  getListQueryBuilder() {
    return this.repositoryRepo.createQueryBuilder('r');
  }

  /**
   * Retrieves a paginated list of repositories with detailed representation, including metadata.
   *
   * @param {number} page - The page number (1-indexed).
   * @param {number} limit - The number of items per page.
   * @returns {Promise<{ items: RepositoryEntity[]; total: number }>} Paginated repository list with metadata.
   */
  async listLong(
    page: number,
    limit: number,
  ): Promise<{ items: RepositoryEntity[]; total: number }> {
    const [items, total] = await this.repositoryRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.metadata', 'm')
      .orderBy('r.ghPushedAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total };
  }

  // region Update

  /**
   * Update a single repository's settings.
   *
   * @param {string} id - Repository ID
   * @param {UpdateRepositoryDto} data - Data to update
   * @returns {Promise<RepositoryEntity>} Updated repository
   */
  async updateRepository(
    id: string,
    data: UpdateRepositoryDto,
  ): Promise<RepositoryEntity> {
    const repo = await this.repositoryRepo.findOne({ where: { id } });
    if (!repo) throw new NotFoundException('Repository not found');

    repo.ignored = data.ignored ?? repo.ignored;
    repo.ignoreReason = RepositoryIgnoreChangeReason.MANUAL;

    await this.repositoryRepo.save(repo);
    return repo;
  }

  /**
   * Update multiple repositories' settings.
   *
   * @param {string[]} ids - Array of repository IDs
   * @param {BulkUpdateRepositoryDto} data - Data to update
   * @returns {Promise<RepositoryEntity[]>} Updated repositories
   */
  async bulkUpdateRepository(
    ids: string[],
    data: BulkUpdateRepositoryDto,
  ): Promise<RepositoryEntity[]> {
    const repos = await this.repositoryRepo.findBy({ id: In(ids) });

    if (repos.length === 0)
      throw new NotFoundException('No repositories found');

    repos.forEach((repo) => {
      repo.ignored = data.ignored ?? repo.ignored;
      repo.ignoreReason = RepositoryIgnoreChangeReason.MANUAL;
    });

    await this.repositoryRepo.save(repos);
    return repos;
  }

  // region Branches

  /**
   * Retrieves a paginated list of active branches for a specific repository.
   *
   * @param {string} repositoryId - The ID of the repository to retrieve branches for.
   * @param {number} page - The page number (1-indexed).
   * @param {number} limit - The number of items per page.
   * @returns {Promise<{ items: RepositoryBranchEntity[]; total: number }>} Paginated branch list.
   * @throws {NotFoundException} If the repository is not found.
   */
  async listBranches(
    repositoryId: string,
    page: number,
    limit: number,
  ): Promise<{ items: RepositoryBranchEntity[]; total: number }> {
    // Verify the repository exists
    const repo = await this.repositoryRepo.findOne({
      where: { id: repositoryId },
    });
    if (!repo) throw new NotFoundException('Repository not found');

    // Fetch active branches (deletedAt is null)
    const [items, total] = await this.branchRepo.findAndCount({
      order: {
        isDefault: 'DESC',
        name: 'ASC',
      },
      skip: (page - 1) * limit,
      take: limit,
      where: {
        deletedAt: IsNull(),
        repositoryId,
      },
    });

    return { items, total };
  }
}

import { GithubRepositoryMetadata } from '@/github/types/github-repository.types';
import { RepositoryIgnoreChangeReason } from '@/repository/enums/repository-ignore-change-reason.enum';
import { Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager, QueryDeepPartialEntity } from 'typeorm';
import { RepositoryMetadataEntity } from '../../repository/entities/repository-metadata.entity';
import { RepositoryEntity } from '../../repository/entities/repository.entity';

/**
 * Repository store.
 *
 * Handles operations related to repositories and their metadata, always in
 * relation to a GitHub Account ID.
 */
@Injectable()
export class RepositoryStore {
  private readonly logger = new Logger(RepositoryStore.name);

  constructor(private readonly dataSource: DataSource) {}

  /**
   * Upserts a repository and its metadata.
   *
   * @param ghAccountId - GitHub Account ID (external ID, used for lookup)
   * @param repositoryData - Repository data from GitHub
   * @returns The upserted repository entity
   */
  async upsert(
    ghAccountId: string,
    repositoryData: GithubRepositoryMetadata,
  ): Promise<RepositoryEntity> {
    const {
      archived: isArchived,
      created_at: ghCreatedAt,
      disabled: isDisabled,
      full_name: ghFullName,
      id: ghId,
      name: ghName,
      pushed_at: ghPushedAt,
      updated_at: ghUpdatedAt,
    } = repositoryData;

    this.logger.debug(
      `Upserting repository metadata for account ${ghAccountId}, repo ${ghFullName} (ID: ${ghId})`,
    );

    return this.dataSource.transaction(async (manager) => {
      // Resolve internal accountId from ghAccountId
      const { GithubAccountEntity } =
        await import('@/github/entities/github-account.entity');
      const accountRepo = manager.getRepository(GithubAccountEntity);
      const account = await accountRepo.findOne({
        where: { ghAccountId },
      });

      if (!account) {
        throw new Error(
          `GitHub account not found for ghAccountId=${ghAccountId}. Ensure the account is registered.`,
        );
      }

      const accountId = account.id;

      const parsed = {
        accountId,
        ghCreatedAt: ghCreatedAt ? new Date(ghCreatedAt) : null,
        ghFullName,
        ghId: String(ghId),
        ghName,
        ghPushedAt: ghPushedAt ? new Date(ghPushedAt) : null,
        ghUpdatedAt: ghUpdatedAt ? new Date(ghUpdatedAt) : null,
      };

      const repoRepo = manager.getRepository(RepositoryEntity);
      const metaRepo = manager.getRepository(RepositoryMetadataEntity);

      // Upsert repository row by the compound unique key:
      await repoRepo.upsert(parsed, {
        conflictPaths: ['accountId', 'ghId'],
      });

      // Load repo id (UUID) even if soft-deleted:
      const repo = await repoRepo.findOneOrFail({
        where: { accountId, ghId: parsed.ghId },
        withDeleted: true,
      });

      // Always upsert metadata; never delete it:
      await metaRepo.upsert(
        {
          payload: repositoryData,
          repositoryId: repo.id,
        } as unknown as QueryDeepPartialEntity<RepositoryMetadataEntity>,
        { conflictPaths: ['repositoryId'] },
      );

      // Optional ignore automation (does not block metadata updates):
      if (isArchived || isDisabled) {
        await this.setIgnoredByInternalId(
          repo.id,
          true,
          isArchived
            ? RepositoryIgnoreChangeReason.ARCHIVED
            : RepositoryIgnoreChangeReason.DISABLED,
          manager,
        );
      }

      this.logger.debug(
        `Upserted repository metadata for account ${ghAccountId}, repo ${ghFullName} (ID: ${ghId}, internal ID ${repo.id})`,
      );
      return repo;
    });
  }

  /**
   * Soft-deletes a repository by its GitHub Account ID and GitHub ID.
   *
   * @param ghAccountId - GitHub Account ID (external)
   * @param ghId - GitHub repository ID (external)
   * @returns True if a repository was soft-deleted, false otherwise
   */
  async softDeleteByKey(ghAccountId: string, ghId: string): Promise<boolean> {
    this.logger.debug(
      `Soft-deleting repository with GitHub ID ${ghId} for account ${ghAccountId}`,
    );
    return this.dataSource.transaction(async (manager) => {
      // Resolve internal accountId
      const { GithubAccountEntity } =
        await import('@/github/entities/github-account.entity');
      const accountRepo = manager.getRepository(GithubAccountEntity);
      const account = await accountRepo.findOne({
        where: { ghAccountId },
      });

      if (!account) {
        throw new Error(
          `GitHub account not found for ghAccountId=${ghAccountId}`,
        );
      }

      const repoRepo = manager.getRepository(RepositoryEntity);
      const res = await repoRepo.softDelete({ accountId: account.id, ghId });

      this.logger.debug(
        res.affected && res.affected > 0
          ? `Soft-deleted repository with GitHub ID ${ghId} for account ${ghAccountId}`
          : `No repository to soft-delete with GitHub ID ${ghId} for account ${ghAccountId}`,
      );
      return (res.affected ?? 0) > 0;
    });
  }

  /**
   * Restores a soft-deleted repository by its GitHub Account ID and GitHub ID.
   *
   * @param ghAccountId - GitHub Account ID (external)
   * @param ghId - GitHub repository ID (external)
   * @returns True if a repository was restored, false otherwise
   */
  async restoreByKey(ghAccountId: string, ghId: string): Promise<boolean> {
    this.logger.debug(
      `Restoring repository with GitHub ID ${ghId} for account ${ghAccountId}`,
    );

    return this.dataSource.transaction(async (manager) => {
      // Resolve internal accountId
      const { GithubAccountEntity } =
        await import('@/github/entities/github-account.entity');
      const accountRepo = manager.getRepository(GithubAccountEntity);
      const account = await accountRepo.findOne({
        where: { ghAccountId },
      });

      if (!account) {
        throw new Error(
          `GitHub account not found for ghAccountId=${ghAccountId}`,
        );
      }

      const repoRepo = manager.getRepository(RepositoryEntity);
      const res = await repoRepo.restore({ accountId: account.id, ghId });

      this.logger.debug(
        res.affected && res.affected > 0
          ? `Restored repository with GitHub ID ${ghId} for account ${ghAccountId}`
          : `No repository to restore with GitHub ID ${ghId} for account ${ghAccountId}`,
      );
      return (res.affected ?? 0) > 0;
    });
  }

  /**
   * Sets the ignored status of a repository by its GitHub Account ID and GitHub ID.
   *
   * @param ghAccountId - GitHub Account ID (external)
   * @param ghId - GitHub repository ID (external)
   * @param ignored - Whether to ignore the repository
   * @param ignoreReason - Reason for changing the ignore status
   * @param manager - Optional EntityManager for transaction context
   * @returns True if the ignored status was changed, false otherwise
   */
  async setIgnoredByKey(
    ghAccountId: string,
    ghId: string,
    ignored: boolean,
    ignoreReason: RepositoryIgnoreChangeReason,
    manager?: EntityManager,
  ): Promise<boolean> {
    const execute = async (tx: EntityManager) => {
      this.logger.debug(
        `Setting ignored=${ignored} (reason: ${ignoreReason}) for repository with GitHub ID ${ghId} for account ${ghAccountId}`,
      );

      // Resolve internal accountId
      const { GithubAccountEntity } =
        await import('@/github/entities/github-account.entity');
      const accountRepo = tx.getRepository(GithubAccountEntity);
      const account = await accountRepo.findOne({
        where: { ghAccountId },
      });

      if (!account) {
        throw new Error(
          `GitHub account not found for ghAccountId=${ghAccountId}`,
        );
      }

      const repoRepo = tx.getRepository(RepositoryEntity);

      const repo = await repoRepo.findOneOrFail({
        where: { accountId: account.id, ghId },
        withDeleted: true,
      });

      if (repo.ignored === ignored) return false;
      if (repo.ignoreReason === RepositoryIgnoreChangeReason.MANUAL)
        return false;

      const res = await repoRepo.update(
        { id: repo.id },
        { ignored, ignoreReason },
      );

      this.logger.debug(
        res.affected && res.affected > 0
          ? `Set ignored=${ignored} for repository with GitHub ID ${ghId} for account ${ghAccountId}`
          : `No change to ignored status for repository with GitHub ID ${ghId} for account ${ghAccountId}`,
      );
      return (res.affected ?? 0) > 0;
    };

    return manager ? execute(manager) : this.dataSource.transaction(execute);
  }

  /**
   * Sets the ignored status of a repository by its internal ID.
   *
   * @param repositoryId - Repository internal ID (UUID)
   * @param ignored - Whether to ignore the repository
   * @param ignoreReason - Reason for changing the ignore status
   * @param manager - Optional EntityManager for transaction context
   * @returns True if the ignored status was changed, false otherwise
   */
  async setIgnoredByInternalId(
    repositoryId: string,
    ignored: boolean,
    ignoreReason: RepositoryIgnoreChangeReason,
    manager?: EntityManager,
  ): Promise<boolean> {
    const execute = async (tx: EntityManager) => {
      this.logger.debug(
        `Setting ignored=${ignored} (reason: ${ignoreReason}) for repository with internal ID ${repositoryId}`,
      );
      const repoRepo = tx.getRepository(RepositoryEntity);

      const repo = await repoRepo.findOneOrFail({
        where: { id: repositoryId },
        withDeleted: true,
      });

      if (repo.ignored === ignored) return false;
      if (repo.ignoreReason === RepositoryIgnoreChangeReason.MANUAL)
        return false;

      const res = await repoRepo.update(
        { id: repositoryId },
        { ignored, ignoreReason },
      );

      this.logger.debug(
        res.affected && res.affected > 0
          ? `Set ignored=${ignored} for repository with internal ID ${repositoryId}`
          : `No change to ignored status for repository with internal ID ${repositoryId}`,
      );
      return (res.affected ?? 0) > 0;
    };

    return manager ? execute(manager) : this.dataSource.transaction(execute);
  }
}

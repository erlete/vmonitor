import { RepositoryBranchEntity } from '@/repository/entities/repository-branch.entity';
import { Injectable, Logger } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { RepositoryIgnoreChangeReason } from '../enums/repository-ignore-change-reason.enum';

/**
 * Branch snapshot type.
 */
export type BranchSnapshot = { headSha: null | string; name: string };

/**
 * Repository branch store.
 *
 * This store handles operations related to repository branches.
 */
@Injectable()
export class RepositoryBranchStore {
  private readonly logger = new Logger(RepositoryBranchStore.name);

  constructor(private readonly dataSource: DataSource) {}

  /**
   * Boot-time snapshot sync: upsert all branches, then soft-delete missing ones.
   * Also enforces a single default branch in-code (no partial unique indexes).
   */
  async syncSnapshot(params: {
    branches: BranchSnapshot[];
    defaultBranchName: null | string;
    repositoryId: string; // uuid
    seenAt?: Date;
  }): Promise<void> {
    const { branches, defaultBranchName, repositoryId } = params;
    this.logger.debug(
      `Syncing branch snapshot for repository ${repositoryId} with ${branches.length} branches`,
    );

    const now = params.seenAt ?? new Date();
    const defaultFullRef = defaultBranchName
      ? `refs/heads/${defaultBranchName}`
      : null;

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RepositoryBranchEntity);

      // 1) Upsert snapshot (revives deleted rows)
      if (branches.length) {
        await repo.upsert(
          branches.map((b) => {
            const fullRef = `refs/heads/${b.name}`;
            return {
              deletedAt: null,
              fullRef,
              headSha: b.headSha,
              isDefault: defaultFullRef ? fullRef === defaultFullRef : false,
              lastSeenAt: now,
              name: b.name,
              repositoryId,
            };
          }),
          ['repositoryId', 'fullRef'],
        );
      }

      // 2) Soft-delete active branches missing from snapshot
      const wanted = new Set(branches.map((b) => `refs/heads/${b.name}`));

      const active = await repo.find({
        select: { fullRef: true, id: true },
        where: { deletedAt: IsNull(), repositoryId },
      });

      const toDelete = active.filter((row) => !wanted.has(row.fullRef));
      if (toDelete.length) {
        await repo
          .createQueryBuilder()
          .update()
          .set({ deletedAt: now, isDefault: false, lastSeenAt: now })
          .where('id = ANY(:ids)', { ids: toDelete.map((r) => r.id) })
          .execute();
      }

      // 3) Enforce single default in-code
      await repo.update({ repositoryId }, { isDefault: false });

      if (defaultFullRef) {
        await repo.update(
          { fullRef: defaultFullRef, repositoryId },
          { deletedAt: null, isDefault: true, lastSeenAt: now },
        );
      }

      // 4) Check final branch count and mark repository as ignored if zero
      const finalCount = await repo.count({
        where: { deletedAt: IsNull(), repositoryId },
      });

      if (finalCount === 0) {
        const { RepositoryEntity } =
          await import('@/repository/entities/repository.entity');
        const repoRepo = manager.getRepository(RepositoryEntity);
        await repoRepo.update(
          { id: repositoryId },
          {
            ignored: true,
            ignoreReason: RepositoryIgnoreChangeReason.NO_BRANCHES,
          },
        );
        this.logger.warn(
          `Repository ${repositoryId} marked as ignored: no active branches remaining`,
        );
      } else {
        // 4.1. Check if repository is ignored due to NO_BRANCHES and unignore if so:
        const { RepositoryEntity } =
          await import('@/repository/entities/repository.entity');
        const repoRepo = manager.getRepository(RepositoryEntity);
        const repository = await repoRepo.findOne({
          where: { id: repositoryId },
        });
        if (
          repository?.ignored &&
          repository.ignoreReason === RepositoryIgnoreChangeReason.NO_BRANCHES
        ) {
          await repoRepo.update(
            { id: repositoryId },
            { ignored: false, ignoreReason: null },
          );
          this.logger.log(
            `Repository ${repositoryId} unignored: active branches present`,
          );
        }
      }

      this.logger.debug(
        `Synced branch snapshot for repository ${repositoryId}: upserted ${branches.length} branches, soft-deleted ${toDelete.length} branches, final count ${finalCount}`,
      );
    });
  }

  /**
   * Webhook create event: record branch existence (headSha may be unknown).
   */
  async touchFromCreate(params: {
    fullRef: string; // refs/heads/...
    name: string;
    repositoryId: string; // uuid
    seenAt?: Date;
  }): Promise<void> {
    const now = params.seenAt ?? new Date();

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RepositoryBranchEntity);

      await repo.upsert(
        [
          {
            deletedAt: null,
            fullRef: params.fullRef,
            headSha: null,
            lastSeenAt: now,
            name: params.name,
            repositoryId: params.repositoryId,
          },
        ],
        ['repositoryId', 'fullRef'],
      );
    });
  }

  /**
   * Webhook push event: update headSha and revive if soft-deleted.
   */
  async touchFromPush(params: {
    fullRef: string; // refs/heads/...
    headSha: string;
    repositoryId: string; // uuid
    seenAt?: Date;
  }): Promise<void> {
    const now = params.seenAt ?? new Date();
    const name = params.fullRef.replace(/^refs\/heads\//, '');

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RepositoryBranchEntity);

      await repo.upsert(
        [
          {
            deletedAt: null,
            fullRef: params.fullRef,
            headSha: params.headSha,
            lastSeenAt: now,
            name,
            repositoryId: params.repositoryId,
          },
        ],
        ['repositoryId', 'fullRef'],
      );
    });
  }

  /**
   * Webhook delete event: soft-delete branch row.
   */
  async softDelete(params: {
    deletedAt?: Date;
    fullRef: string; // refs/heads/...
    repositoryId: string; // uuid
  }): Promise<void> {
    const now = params.deletedAt ?? new Date();

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RepositoryBranchEntity);

      await repo.update(
        { fullRef: params.fullRef, repositoryId: params.repositoryId },
        { deletedAt: now, isDefault: false, lastSeenAt: now },
      );
    });
  }

  /**
   * Repository edited event: keep default branch correct.
   */
  async touchDefaultBranch(params: {
    defaultBranchName: string;
    repositoryId: string; // uuid
    seenAt?: Date;
  }): Promise<void> {
    const now = params.seenAt ?? new Date();
    const defaultFullRef = `refs/heads/${params.defaultBranchName}`;

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RepositoryBranchEntity);

      await repo.update(
        { repositoryId: params.repositoryId },
        { isDefault: false },
      );

      await repo.upsert(
        [
          {
            deletedAt: null,
            fullRef: defaultFullRef,
            isDefault: true,
            lastSeenAt: now,
            name: params.defaultBranchName,
            repositoryId: params.repositoryId,
          },
        ],
        ['repositoryId', 'fullRef'],
      );
    });
  }

  /**
   * Finds a branch by repository ID and full ref.
   *
   * @param repositoryId - Repository internal ID (UUID)
   * @param fullRef - Full branch reference (e.g., 'refs/heads/main')
   * @returns The branch entity or null if not found
   */
  async findByRepositoryAndRef(
    repositoryId: string,
    fullRef: string,
  ): Promise<null | RepositoryBranchEntity> {
    return this.dataSource.getRepository(RepositoryBranchEntity).findOne({
      where: { deletedAt: IsNull(), fullRef, repositoryId },
    });
  }
}

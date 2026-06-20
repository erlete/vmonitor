import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository as TRepository } from 'typeorm';
import { GithubAccountEntity } from '../entities/github-account.entity';

/**
 * Parameters for upserting a GitHub Account.
 *
 * @remarks
 * Setting activity status is optional. A difference between the provided value
 * and the current DB status for the account will mark the account as active or
 * inactive, with the parameter taking precedence over existing DB data.
 */
export interface UpsertGithubAccountParams {
  ghAccountId: string;
  ghAccountLogin: string;
  ghAccountType: string;
  ghAppId: string;
  ghAppKey: string;
  ghAppInstallationId: string;
  isActive?: boolean;
}

/**
 * Github Account Store.
 *
 * @remarks
 * This store is essential for managing multi-org, multi-app GitHub setups for
 * both users and organizations alike. It provides all necessary data to
 * determine which GitHub App and installation is associated with incoming
 * webhooks and API requests.
 */
@Injectable()
export class GithubAccountStore {
  private readonly logger = new Logger(GithubAccountStore.name);

  constructor(
    @InjectRepository(GithubAccountEntity)
    private readonly githubAccountRepo: TRepository<GithubAccountEntity>,
  ) {}

  // region Creation / Update

  /**
   * Upserts a GitHub Account record.
   *
   * @remarks
   * If the record already exists, it is updated; otherwise, a new record is created.
   *
   * @see {@link UpsertGithubAccountParams} for parameter details.
   */
  async upsertAccount(
    params: UpsertGithubAccountParams,
  ): Promise<GithubAccountEntity> {
    const existing = await this.githubAccountRepo.findOne({
      where: { ghAccountId: params.ghAccountId },
    });

    if (existing) {
      const changed =
        existing.ghAccountId !== params.ghAccountId ||
        existing.ghAccountLogin !== params.ghAccountLogin ||
        existing.ghAccountType !== params.ghAccountType ||
        existing.ghAppId !== params.ghAppId ||
        existing.ghAppKey !== params.ghAppKey ||
        existing.ghAppInstallationId !== params.ghAppInstallationId;

      existing.ghAccountId = params.ghAccountId;
      existing.ghAccountLogin = params.ghAccountLogin;
      existing.ghAccountType = params.ghAccountType;
      existing.ghAppId = params.ghAppId;
      existing.ghAppKey = params.ghAppKey;
      existing.ghAppInstallationId = params.ghAppInstallationId;

      const saved = await this.githubAccountRepo.save(existing);

      // Notify general changes:
      if (changed) {
        this.logger.debug(
          `Updated account ${params.ghAccountId} (appKey=${params.ghAppKey}, account=${params.ghAccountLogin})`,
        );
      }

      // Deactivate or reactivate as needed:
      if (!existing.isActive && (params.isActive ?? true)) {
        this.logger.log(
          `Reactivating account ${params.ghAccountId} (appKey=${params.ghAppKey}, account=${params.ghAccountLogin})`,
        );

        await this.activateAccount(params.ghAccountId);
      } else if (existing.isActive && params.isActive === false) {
        this.logger.log(
          `Deactivating account ${params.ghAccountId} (appKey=${params.ghAppKey}, account=${params.ghAccountLogin})`,
        );

        await this.deactivateAccount(params.ghAccountId);
      }

      return saved;
    }

    // Create new record:
    const created = this.githubAccountRepo.create({
      ghAccountId: params.ghAccountId,
      ghAccountLogin: params.ghAccountLogin,
      ghAccountType: params.ghAccountType,
      ghAppId: params.ghAppId,
      ghAppInstallationId: params.ghAppInstallationId,
      ghAppKey: params.ghAppKey,
      isActive: true,
      uninstalledAt: null,
    });

    const saved = await this.githubAccountRepo.save(created);

    this.logger.log(
      `Created account ${params.ghAccountId} (appKey=${params.ghAppKey}, account=${params.ghAccountLogin})`,
    );

    return saved;
  }

  // region Activation / Deactivation

  /**
   * Activates or reactivates an account.
   *
   * @param {string} ghAccountId - The GitHub Account ID.
   * @returns {Promise<void>}
   */
  private async activateAccount(ghAccountId: string): Promise<void> {
    try {
      // Activate or reactivate account:
      await this.githubAccountRepo.update(
        { ghAccountId },
        { isActive: true, uninstalledAt: null },
      );

      // Activate or reactivate account repositories:
      await this.githubAccountRepo.manager
        .createQueryBuilder()
        .update('repository')
        .set({ deletedAt: null })
        .where('gh_account_id = :ghAccountId', {
          ghAccountId,
        })
        .execute();

      this.logger.log(
        `Reactivated installation ${ghAccountId} and its repositories`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to reactivate installation ${ghAccountId}: ${error}`,
      );
    }
  }

  /**
   * Deactivates an account.
   *
   * @param {string} ghAccountId - The GitHub Account ID.
   * @returns {Promise<void>}
   */
  private async deactivateAccount(ghAccountId: string): Promise<void> {
    try {
      // Deactivate installation:
      await this.githubAccountRepo.update(
        { ghAccountId },
        { isActive: false, uninstalledAt: new Date() },
      );

      // Soft-delete installation repositories:
      await this.githubAccountRepo.manager
        .createQueryBuilder()
        .update('repository')
        .set({ deletedAt: new Date() })
        .where('gh_account_id = :ghAccountId', { ghAccountId })
        .execute();

      this.logger.log(
        `Deactivated account ${ghAccountId} and its repositories`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to deactivate installation ${ghAccountId}: ${error}`,
      );
    }
  }

  // region Lookups

  /**
   * Gets a GitHub account entity by its GitHub Account ID.
   *
   * @param ghAccountId - GitHub Account ID (external)
   * @returns The account entity or null if not found
   */
  async getByGhAccountId(
    ghAccountId: string,
  ): Promise<GithubAccountEntity | null> {
    return this.githubAccountRepo.findOne({
      where: { ghAccountId },
    });
  }

  /**
   * Resolves app information for a given account ID.
   *
   * @remarks
   * This lookup is critical for multi-app setups.
   *
   * @param {string} ghAccountId - The GitHub Account ID.
   * @returns {Promise<{ghAppKey: string; ghAppId: string; ghAppInstallationId: string;} | null>} - The app information or null if not found.
   */
  async getAppInformationForAccount(ghAccountId: string): Promise<{
    ghAppId: string;
    ghAppInstallationId: string;
    ghAppKey: string;
  } | null> {
    const row = await this.githubAccountRepo.findOne({
      where: { ghAccountId },
    });

    if (!row) return null;

    return {
      ghAppId: row.ghAppId,
      ghAppInstallationId: row.ghAppInstallationId,
      ghAppKey: row.ghAppKey,
    };
  }

  // region Statuses

  async isActiveAccount(ghAccountId: string): Promise<boolean> {
    const row = await this.githubAccountRepo.findOne({
      where: { ghAccountId },
    });

    return !!row?.isActive;
  }
}

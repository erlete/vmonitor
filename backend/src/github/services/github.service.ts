import {
  LOCKFILE_FETCH_FILENAMES,
  LOCKFILE_FETCH_MAX_BLOB_BYTES,
  LOCKFILE_FETCH_MAX_FILES,
  LOCKFILE_FETCH_MAX_TOTAL_BYTES,
} from '@/github/constants/lockfile-fetch.constants';
import { RepositoryBranchStore } from '@/repository/stores/repository-branch.store';
import { RepositoryStore } from '@/repository/stores/repository.store';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Octokit } from '@octokit/rest';
import { Repository as TRepository } from 'typeorm';
import { RepositoryEntity } from '../../repository/entities/repository.entity';
import { GithubAccountStore } from '../stores/github-account.store';
import type { GithubRepositoryMetadata } from '../types/github-repository.types';
import { GitHubAppRegistryService } from './github-app-registry.service';

// @TODO: Move types to proper file
type GithubBranchItem = {
  commit?: { sha?: string };
  name: string;
};

export type GithubBranchSnapshot = {
  headSha: null | string;
  name: string;
};

/**
 * One repo-relative file fetched via the lockfile-only path.
 */
export type LockfileSnapshotFile = {
  content: string;
  path: string;
};

/**
 * Result of a lockfile-only fetch: the matched manifest/lock files plus whether
 * the GitHub tree was truncated (in which case the caller must fall back to the
 * full archive to avoid missing scopes).
 */
export type LockfileSnapshotResult = {
  files: LockfileSnapshotFile[];
  truncated: boolean;
};

/**
 * GitHubService
 *
 * @remarks
 * Multi-app + multi-installation GitHub integration.
 *
 * Key points:
 * - We support multiple GitHub Apps, loaded (decrypted) from the DB-backed
 *   `GitHubAppRegistryService`.
 * - Startup sync is performed per app and per installation:
 *   - List installations via app-auth (`GET /app/installations`)
 *   - For each installation list repositories via installation-auth (`GET /installation/repositories`)
 * - A `github_account` table persists installation -> app mapping.
 * - We never hard-delete anything; uninstall reconciliation soft-deletes repositories.
 *
 * Important:
 * - This service does NOT handle installation_repositories webhook events by design.
 * - Webhook-driven repo updates continue to be handled by the webhook processor.
 */
@Injectable()
export class GitHubService implements OnModuleInit {
  private readonly logger = new Logger(GitHubService.name);

  private resolveReady!: () => void;
  readonly ready = new Promise<void>((res) => (this.resolveReady = res));

  constructor(
    @InjectRepository(RepositoryEntity)
    private readonly repositoriesRepo: TRepository<RepositoryEntity>,

    private readonly repositoryStore: RepositoryStore,
    private readonly branchStore: RepositoryBranchStore,

    private readonly appRegistry: GitHubAppRegistryService,
    private readonly installationStore: GithubAccountStore,
  ) {}

  async onModuleInit() {
    this.logger.log('GitHubService initialization started');

    // Ensure app registry is ready (keys loaded, private keys available).
    await this.appRegistry.ready;

    // Kick off startup sync in background; `ready` resolves once all apps are synced.
    this.syncAllAppsFromGitHub()
      .catch((error) => {
        this.logger.error(
          `Startup sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error instanceof Error ? error.stack : undefined,
        );
      })
      .finally(() => {
        this.resolveReady();
        this.logger.log('GitHubService initialization completed');
      });
  }

  /**
   * Retrieves an installation token for the installation ID.
   *
   * @remarks
   * Requires that `github_account` mapping exists for the installation.
   * This mapping is created/maintained by startup reconciliation.
   */
  async getInstallationToken(ghAccountId: string): Promise<null | string> {
    const appInfo =
      await this.installationStore.getAppInformationForAccount(ghAccountId);

    if (!appInfo?.ghAppKey) {
      throw new Error(
        `Cannot resolve appKey for installation ${ghAccountId}. Ensure startup sync has completed and the installation is known.`,
      );
    }

    const { ghAppInstallationId, ghAppKey } = appInfo;

    const isActive = await this.installationStore.isActiveAccount(ghAccountId);

    if (!isActive) {
      this.logger.warn(
        `Requested token for inactive installation ${ghAccountId} (appKey=${ghAppKey})`,
      );
      return null;
    }

    return this.appRegistry.getInstallationToken(ghAppKey, ghAppInstallationId);
  }

  /**
   * Returns an installation-scoped Octokit client for a known installation.
   */
  async getInstallationClient(ghAccountId: string) {
    const appInfo =
      await this.installationStore.getAppInformationForAccount(ghAccountId);

    if (!appInfo?.ghAppKey) {
      throw new Error(
        `Cannot resolve appKey for installation ${ghAccountId}. Ensure startup sync has completed and the installation is known.`,
      );
    }

    const { ghAppKey } = appInfo;

    return this.appRegistry.getInstallationClient(ghAppKey, ghAccountId);
  }

  /**
   * Fetches only the dependency manifests/lockfiles for a repository at a SHA,
   * via the Git Trees + Blobs API - no full archive download.
   *
   * @remarks
   * Lists the recursive tree once (metadata only), selects the files the offline
   * engine needs ({@link LOCKFILE_FETCH_FILENAMES}), and downloads just those
   * blobs. Because the tree is fetched by an immutable commit SHA, the content
   * is itself content-addressed (no ETag needed). Throws on a truncated tree or
   * when the per-file/total/count limits are exceeded so the caller can fall
   * back to the full archive; the returned `truncated` flag signals the same.
   *
   * @param githubToken - A valid installation access token for the repository
   *   (the same token the full-archive path uses); authenticates the Trees/Blobs
   *   requests directly, avoiding a redundant installation-client resolution.
   */
  async fetchLockfileSnapshot(
    githubToken: string,
    owner: string,
    repo: string,
    sha: string,
  ): Promise<LockfileSnapshotResult> {
    const client = new Octokit({ auth: githubToken });

    const treeRes = await client.request(
      'GET /repos/{owner}/{repo}/git/trees/{tree_sha}',
      { owner, recursive: 'true', repo, tree_sha: sha },
    );

    const truncated = treeRes.data.truncated === true;
    const matches = (treeRes.data.tree ?? []).filter(
      (e) =>
        e.type === 'blob' &&
        typeof e.path === 'string' &&
        typeof e.sha === 'string' &&
        LOCKFILE_FETCH_FILENAMES.has(this.posixBasename(e.path)) &&
        (e.size ?? 0) <= LOCKFILE_FETCH_MAX_BLOB_BYTES,
    );

    if (matches.length > LOCKFILE_FETCH_MAX_FILES) {
      throw new Error(
        `Lockfile fetch matched ${matches.length} files for ${owner}/${repo}@${sha} (limit ${LOCKFILE_FETCH_MAX_FILES})`,
      );
    }

    const files: LockfileSnapshotFile[] = [];
    let totalBytes = 0;
    for (const entry of matches) {
      const blobRes = await client.request(
        'GET /repos/{owner}/{repo}/git/blobs/{file_sha}',
        { file_sha: entry.sha, owner, repo },
      );
      const buf =
        blobRes.data.encoding === 'base64'
          ? Buffer.from(blobRes.data.content, 'base64')
          : Buffer.from(blobRes.data.content ?? '', 'utf8');

      totalBytes += buf.length;
      if (totalBytes > LOCKFILE_FETCH_MAX_TOTAL_BYTES) {
        throw new Error(
          `Lockfile fetch total size for ${owner}/${repo}@${sha} exceeds ${LOCKFILE_FETCH_MAX_TOTAL_BYTES} bytes`,
        );
      }

      files.push({ content: buf.toString('utf8'), path: entry.path });
    }

    this.logger.debug(
      `Lockfile-only fetch for ${owner}/${repo}@${sha}: ${files.length} files (${totalBytes} bytes, truncated=${truncated})`,
    );

    return { files, truncated };
  }

  /**
   * Basename of a POSIX (GitHub tree) path.
   */
  private posixBasename(p: string): string {
    const idx = p.lastIndexOf('/');
    return idx === -1 ? p : p.slice(idx + 1);
  }

  // region Startup Sync

  private async listInstallationRepositories(
    client: any,
  ): Promise<GithubRepositoryMetadata[]> {
    const repoMetadatas: GithubRepositoryMetadata[] = [];
    let page = 1;

    while (true) {
      const res = await client.request('GET /installation/repositories', {
        page,
        per_page: 100,
      });

      const repos = res.data.repositories as GithubRepositoryMetadata[];

      repoMetadatas.push(...repos);
      if (repos.length < 100) break;
      page += 1;
    }

    return repoMetadatas;
  }

  private async listInstallations(appKey: string): Promise<any[]> {
    const appClient = this.appRegistry.getAppClient(appKey);

    const installations: any[] = [];
    let page = 1;

    while (true) {
      const res = await appClient.request('GET /app/installations', {
        page,
        per_page: 100,
      });

      const items = res.data as any[];
      installations.push(...items);

      if (items.length < 100) break;
      page += 1;
    }

    return installations;
  }

  private async restoreRepositoriesForInstallation(
    ghAccountId: string,
  ): Promise<void> {
    // Restore all soft-deleted repositories for this installation.
    try {
      const result = await this.repositoriesRepo.restore({
        accountId: ghAccountId,
      });

      this.logger.debug(
        `Restored repos for installation ${ghAccountId} (affected=${result?.affected ?? 0})`,
      );
    } catch (error: any) {
      this.logger.error(
        `Failed to restore repos for installation ${ghAccountId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async softDeleteRepositoriesForInstallation(
    ghAccountId: string,
  ): Promise<void> {
    // Soft-delete all repositories for this installation.
    // This relies on RepositoryEntity using TypeORM soft delete (DeleteDateColumn).
    try {
      const result = await this.repositoriesRepo.softDelete({
        accountId: ghAccountId,
      });

      this.logger.debug(
        `Soft-deleted repos for installation ${ghAccountId} (affected=${result?.affected ?? 0})`,
      );
    } catch (error: any) {
      this.logger.error(
        `Failed to soft-delete repos for installation ${ghAccountId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async syncAccountRepositories(params: {
    ghAccountId: string;
    ghAppInstallationId: string;
    ghAppKey: string;
  }): Promise<void> {
    const { ghAccountId, ghAppInstallationId, ghAppKey } = params;

    const client = this.appRegistry.getInstallationClient(
      ghAppKey,
      ghAppInstallationId,
    );

    const repositories = await this.listInstallationRepositories(client);

    this.logger.log(
      `Syncing account repositories for ${ghAppKey} - Found ${repositories.length} repos`,
    );

    let created = 0;
    let updated = 0;
    let errors = 0;

    // Resolve internal accountId from ghAccountId
    const account = await this.installationStore.getByGhAccountId(ghAccountId);
    if (!account) {
      this.logger.error(
        `appKey=${ghAppKey} - installation=${ghAccountId} - Account not found in database`,
      );
      return;
    }

    for (const repositoryData of repositories) {
      try {
        const ghRepoId = String((repositoryData as any).id);

        // Determine whether this is created vs updated for logging/metrics:
        const existing = await this.repositoriesRepo.findOne({
          where: {
            accountId: account.id,
            ghId: ghRepoId,
          },
          withDeleted: true,
        });

        // Upsert using store (installation-scoped).
        const repoEntity = await this.repositoryStore.upsert(
          ghAccountId,
          repositoryData,
        );

        const { owner, repo } = this.parseFullNameOrThrow(
          repositoryData.full_name,
        );

        const branches = await this.getBranches({
          client,
          owner,
          repo,
        });

        const defaultBranch = (repositoryData as any).default_branch ?? null;

        await this.branchStore.syncSnapshot({
          branches,
          defaultBranchName: defaultBranch,
          repositoryId: repoEntity.id,
        });

        if (existing) updated++;
        else created++;
      } catch (error: any) {
        errors++;
        this.logger.error(
          `appKey=${ghAppKey} - installation=${ghAccountId} - Failed to sync repo: ${error.message}`,
          error.stack,
        );
      }
    }

    this.logger.log(
      `appKey=${ghAppKey} - installation=${ghAccountId} - Repo sync done: ${created} created, ${updated} updated, ${errors} errors`,
    );
  }

  private async syncAllAppsFromGitHub(): Promise<void> {
    const ghAppKeys = this.appRegistry.getAppKeys();
    this.logger.log(`Starting startup sync for ${ghAppKeys.length} app(s)`);

    await Promise.all(
      ghAppKeys.map(async (ghAppKey) => {
        try {
          await this.syncSingleAppFromGitHub(ghAppKey);
        } catch (error: any) {
          this.logger.error(
            `App sync failed for ${ghAppKey}: ${error.message}`,
            error.stack,
          );
        }
      }),
    );

    this.logger.log('Startup sync finished for all apps');
  }

  private async syncSingleAppFromGitHub(ghAppKey: string): Promise<void> {
    const appClient = this.appRegistry.getAppClient(ghAppKey);
    const ghAppId = this.appRegistry.getAppId(ghAppKey);

    // Quick connectivity check for this app:
    try {
      const res = await appClient.request('GET /app');
      if (res.status !== 200) throw new Error('Non-200 response');
    } catch (error: any) {
      throw new Error(
        `GitHub API connectivity failed for appKey=${ghAppKey}: ${error.message}`,
      );
    }

    this.logger.log(`Sync started for appKey=${ghAppKey}`);
    const installations = await this.listInstallations(ghAppKey);

    this.logger.log(
      `appKey=${ghAppKey} - Found ${installations.length} installation(s)`,
    );
    const presentInstallationIds: string[] = [];

    // Persist installations mapping
    for (const inst of installations) {
      const ghAccountId = String(inst.account.id);
      const ghAccountLogin = String(inst.account.login);
      const ghAccountType = String(inst.account.type);
      const ghAppInstallationId = String(inst.id);

      presentInstallationIds.push(ghAccountId);

      await this.installationStore.upsertAccount({
        ghAccountId,
        ghAccountLogin,
        ghAccountType,
        ghAppId,
        ghAppInstallationId,
        ghAppKey,
      });

      // Sync repos for all present installations
      try {
        await this.syncAccountRepositories({
          ghAccountId,
          ghAppInstallationId,
          ghAppKey,
        });
      } catch (error: any) {
        this.logger.error(
          `appKey=${ghAppKey} - Failed syncing installation ${ghAccountId}: ${error.message}`,
          error.stack,
        );
      }
    }

    this.logger.log(`Sync completed for appKey=${ghAppKey}`);
  }

  // endregion Startup Sync

  // region GitHub Reads (installation-scoped helpers)

  private async getBranches(params: {
    client: any;
    owner: string;
    repo: string;
  }): Promise<GithubBranchSnapshot[]> {
    const { client, owner, repo } = params;

    const branches: GithubBranchSnapshot[] = [];
    let page = 1;
    const per_page = 100;

    while (true) {
      const res = await client.request('GET /repos/{owner}/{repo}/branches', {
        owner,
        page,
        per_page,
        repo,
      });

      const items = res.data as GithubBranchItem[];

      branches.push(
        ...items.map((b) => ({
          headSha: b.commit?.sha ?? null,
          name: b.name,
        })),
      );

      if (items.length < per_page) break;
      page += 1;
    }

    return branches;
  }

  private parseFullNameOrThrow(fullName: unknown): {
    owner: string;
    repo: string;
  } {
    if (typeof fullName !== 'string' || !fullName.includes('/')) {
      throw new Error(`Invalid repository full_name: ${String(fullName)}`);
    }

    const [owner, repo] = fullName.split('/', 2);

    if (!owner || !repo) {
      throw new Error(`Invalid repository full_name: ${fullName}`);
    }

    return { owner, repo };
  }

  // endregion GitHub Reads
}

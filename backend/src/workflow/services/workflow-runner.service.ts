import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { lockfileOnlyFetchEnabled } from '@/github/constants/lockfile-fetch.constants';
import { GithubAccountEntity } from '@/github/entities/github-account.entity';
import { RepositoryBranchEntity } from '@/repository/entities/repository-branch.entity';
import { RepositoryMetadataEntity } from '@/repository/entities/repository-metadata.entity';
import { RepositoryEntity } from '@/repository/entities/repository.entity';
import { RepositoryArchiveService } from '@/repository/services/repository-archive.service';
import {
  goRustReachabilityLockfiles,
  npmReachabilityEnabled,
  npmReachabilityLockfiles,
  npmReachabilityRepoAllowed,
  reachabilityEnabled,
} from '@/vulnerability/constants/reachability.constants';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import fg from 'fast-glob';
import { DataSource, Repository } from 'typeorm';
import { GitHubService } from '../../github/services/github.service';
import { WorkflowArtifactEntity } from '../entities/workflow-artifact.entity';
import { WorkflowRunEntity } from '../entities/workflow-run.entity';
import { WorkflowEntity } from '../entities/workflow.entity';
import { WorkflowStatus } from '../enums/workflow-status.enum';
import { NodeAuditService } from './node-audit.service';
import { WorkflowTriggerService } from './workflow-trigger.service';
import { WorkflowService } from './workflow.service';

/**
 * Service for executing the pipeline runner.
 *
 * @remarks
 * Implements the converge-loop pattern: processes environments until
 * desiredSha matches lastSuccessSha.
 *
 * Multi-app / multi-installation considerations:
 * - We do not use a singleton GitHub client anymore.
 * - All GitHub tokens/clients are installation-scoped.
 * - Each workflow is identified by accountId (installation), repositoryId, and refId.
 */
@Injectable()
export class WorkflowRunnerService implements OnModuleInit {
  private readonly logger = new Logger(WorkflowRunnerService.name);

  constructor(
    @InjectRepository(WorkflowEntity)
    private readonly workflowRepo: Repository<WorkflowEntity>,
    @InjectRepository(WorkflowRunEntity)
    private readonly workflowRunRepo: Repository<WorkflowRunEntity>,
    @InjectRepository(WorkflowArtifactEntity)
    private readonly workflowArtifactRepo: Repository<WorkflowArtifactEntity>,
    @InjectRepository(RepositoryMetadataEntity)
    private readonly repoMetadataRepo: Repository<RepositoryMetadataEntity>,
    @InjectRepository(RepositoryBranchEntity)
    private readonly repoBranchRepo: Repository<RepositoryBranchEntity>,
    private readonly dataSource: DataSource,
    private readonly workflowService: WorkflowService,
    private readonly archiveService: RepositoryArchiveService,
    private readonly githubService: GitHubService,
    private readonly workflowTriggerService: WorkflowTriggerService,
    private readonly nodeAuditService: NodeAuditService,
  ) {}

  /**
   * Initializes the service.
   *
   * @remarks
   * This service waits for GitHub startup reconciliation to complete (multi-app),
   * then synchronizes audits for all repositories on all branches.
   *
   * IMPORTANT:
   * Startup sync must never execute workflow directly. It should only schedule
   * Bull jobs via WorkflowTriggerService so that:
   * - global concurrency is enforced by Bull worker concurrency
   * - per-workflow uniqueness is enforced by jobId=workflowId
   */
  onModuleInit() {
    // Don't block module initialization - run sync in background
    this.waitForGithubAndSync().catch((error) => {
      this.logger.error(
        `Failed during GitHub wait and repository sync: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        error instanceof Error ? error.stack : undefined,
      );
    });
  }

  /**
   * Waits for GitHub service to be ready, then syncs all repositories.
   */
  private async waitForGithubAndSync(): Promise<void> {
    this.logger.log('Waiting for GitHub service to complete sync...');
    await this.githubService.ready;
    this.logger.log('GitHub service ready, starting repository audit sync');

    await this.syncAllRepositories();
  }

  /**
   * Syncs all repositories by scheduling audits for those whose latest commit SHA
   * does not match the last published SHA.
   *
   * @remarks
   * Uses database branch headSha as the primary source of truth (populated via
   * webhook processing and/or GitHub startup sync). If headSha is missing, falls
   * back to querying GitHub directly (installation-scoped).
   *
   * This method only schedules jobs via WorkflowTriggerService; it does not run
   * workflow in-process.
   */
  private async syncAllRepositories(): Promise<void> {
    this.logger.log('Starting repository audit synchronization...');

    try {
      // Get all non-ignored repositories with metadata, branches, and account
      const activeRepos = await this.dataSource
        .getRepository(RepositoryEntity)
        .createQueryBuilder('repo')
        .innerJoinAndSelect('repo.metadata', 'metadata')
        .innerJoinAndSelect('repo.account', 'account')
        .leftJoinAndSelect(
          'repo.branches',
          'branches',
          'branches.deletedAt IS NULL',
        )
        .where('repo.ignored = :ignored', { ignored: false })
        .andWhere('repo.deletedAt IS NULL')
        .andWhere('account.isActive = :isActive', { isActive: true })
        .getMany();

      this.logger.log(
        `Found ${activeRepos.length} non-ignored repositories to check`,
      );

      let triggered = 0;
      let skipped = 0;
      let errors = 0;

      for (const repository of activeRepos) {
        try {
          // If no branches, skip:
          if (!repository.branches || repository.branches.length === 0) {
            this.logger.warn(
              `No active branches found for ${repository.ghFullName}`,
            );
            skipped++;
            continue;
          }

          // For each branch, enqueue a job:
          for (const branch of repository.branches) {
            try {
              if (branch.headSha === null) {
                this.logger.warn(
                  `Branch ${branch.name} for ${repository.ghFullName} has no headSha in DB`,
                );
                skipped++;
                continue;
              }

              this.logger.log(
                `Scheduling audit for ${repository.ghFullName}@${branch.fullRef} (SHA: ${branch.headSha.substring(
                  0,
                  7,
                )})`,
              );

              await this.workflowTriggerService.triggerWorkflowRun(
                repository.account,
                repository,
                branch,
              );

              triggered++;
            } catch (branchError) {
              errors++;
              this.logger.error(
                `Failed to process branch ${branch.name} for ${repository.ghFullName}: ${
                  branchError instanceof Error
                    ? branchError.message
                    : 'Unknown error'
                }`,
                branchError instanceof Error ? branchError.stack : undefined,
              );
            }
          }
        } catch (error) {
          errors++;
          this.logger.error(
            `Failed to process repository ${repository.ghFullName}: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
            error instanceof Error ? error.stack : undefined,
          );
        }
      }

      this.logger.log(
        `Repository audit sync complete: ${triggered} scheduled, ${skipped} skipped, ${errors} errors`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to sync repository audits: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Executes the converge-loop for a workflow.
   *
   * @remarks
   * This method is intended to be called ONLY from the Bull processor.
   *
   * Converge-loop behavior ("latest wins"):
   * - Reads targetSha from WorkflowEntity
   * - If targetSha changes while running, publish will fail for the stale SHA,
   *   and the loop will continue towards the latest targetSha.
   *
   * @param accountId - Internal account ID (UUID)
   * @param repositoryId - Internal repository ID (UUID)
   * @param refId - Internal branch/ref ID (UUID)
   */
  async runConvergeLoop(
    accountId: string,
    repositoryId: string,
    refId: string,
  ): Promise<void> {
    this.logger.log(
      `Starting converge-loop for account=${accountId}, repo=${repositoryId}, ref=${refId}`,
    );

    // Ensure GitHub mapping is available (multi-app startup sync).
    this.logger.debug(`Waiting for GitHub readiness for account=${accountId}`);
    await this.githubService.ready;

    // Look up the GitHub installation ID from the account
    const account = await this.dataSource
      .getRepository(GithubAccountEntity)
      .findOne({ where: { id: accountId } });

    if (!account) {
      this.logger.error(`GitHub account not found for accountId=${accountId}`);
      return;
    }

    const installationId = account.ghAccountId;

    // Get GitHub token for this installation.
    this.logger.debug(
      `Getting GitHub token for account=${accountId} (installation=${installationId})`,
    );
    const githubToken =
      await this.githubService.getInstallationToken(installationId);

    if (githubToken === null) {
      this.logger.warn(
        `Could not obtain GitHub token for installation ${installationId}, skipping workflow`,
      );
      return;
    }

    this.logger.debug(
      `GitHub token obtained for account=${accountId} (installation=${installationId})`,
    );

    while (true) {
      const shas = await this.workflowService.getShas(
        accountId,
        repositoryId,
        refId,
      );

      if (!shas?.targetSha) {
        this.logger.log(
          `No targetSha for workflow (account=${accountId}, repo=${repositoryId}, ref=${refId}), exiting`,
        );
        return;
      }

      if (shas.targetSha === shas.lastSha) {
        this.logger.log(
          `TargetSha matches lastSha for workflow (account=${accountId}, repo=${repositoryId}, ref=${refId}), converged`,
        );
        return;
      }

      this.logger.log(
        `Processing workflow (account=${accountId}, repo=${repositoryId}, ref=${refId}): targetSha=${shas.targetSha}, lastSha=${shas.lastSha}`,
      );

      // If this pipeline run throws, let Bull handle retries/backoff.
      await this.runPipeline(
        accountId,
        repositoryId,
        refId,
        shas.targetSha,
        githubToken,
      );
    }
  }

  /**
   * Runs one pipeline iteration for a given SHA.
   *
   * @param accountId - Internal account ID
   * @param repositoryId - Internal repository ID
   * @param refId - Internal branch/ref ID
   * @param sha - Git commit SHA to process
   * @param githubToken - GitHub API token
   */
  async runPipeline(
    accountId: string,
    repositoryId: string,
    refId: string,
    sha: string,
    githubToken: string,
  ): Promise<void> {
    // Get workflow entity
    this.logger.debug(
      `Finding workflow for account=${accountId}, repo=${repositoryId}, ref=${refId}`,
    );
    const workflow = await this.workflowService.findByIdentifiers(
      accountId,
      repositoryId,
      refId,
    );

    if (!workflow) {
      const error = `Workflow not found for account=${accountId}, repo=${repositoryId}, ref=${refId}`;
      this.logger.error(error);
      throw new Error(error);
    }

    // Step 1: Create run record
    this.logger.log(
      `Step 1: Creating run record for workflow ${workflow.id}@${sha}`,
    );
    const run = this.workflowRunRepo.create({
      sha,
      startedAt: new Date(),
      status: WorkflowStatus.RUNNING,
      workflowId: workflow.id,
    });
    await this.workflowRunRepo.save(run);

    const runId = run.id;
    this.logger.log(`Run record created successfully - runId: ${runId}`);

    // Update workflow status to RUNNING
    await this.workflowService.setRunning(accountId, repositoryId, refId);

    // Sanitize workflow ID for filesystem usage.
    const safeWorkflowDir = workflow.id.replace(/[^a-zA-Z0-9._-]/g, '_');

    const workspacePath = path.join(
      process.cwd(),
      'tmp',
      safeWorkflowDir,
      runId,
    );
    const archivePath = `${workspacePath}.zip`;

    try {
      // Step 2: Fetch and extract archive
      this.logger.log(
        `Step 2: Fetching and extracting archive for run ${runId}`,
      );
      await this.fetchAndExtract(
        accountId,
        repositoryId,
        sha,
        githubToken,
        archivePath,
        workspacePath,
      );
      this.logger.log(`Archive extracted successfully for run ${runId}`);

      // Step 3: Execute operations
      this.logger.log(`Step 3: Executing operations for run ${runId}`);
      const artifacts = await this.executeOperations(
        workflow.id,
        runId,
        sha,
        workspacePath,
      );
      this.logger.log(
        `Operations completed for run ${runId}: ${artifacts.length} artifacts generated`,
      );

      // Step 4: Persist artifacts
      if (artifacts.length > 0) {
        this.logger.log(
          `Step 4: Persisting ${artifacts.length} artifacts for run ${runId}`,
        );
        await this.persistArtifacts(artifacts);
        this.logger.log(`Artifacts persisted successfully for run ${runId}`);
      } else {
        this.logger.debug(
          `Step 4: No artifacts to persist for run ${runId} (operation services may persist independently)`,
        );
      }

      // Step 5: Atomic publish
      this.logger.log(`Step 5: Attempting atomic publish for run ${runId}`);
      const published = await this.atomicPublish(
        accountId,
        repositoryId,
        refId,
        sha,
        runId,
      );

      if (!published) {
        this.logger.warn(
          `Run ${runId} was superseded by newer SHA, marking as failed`,
        );
        run.status = WorkflowStatus.FAILED;
        run.error = 'Superseded by newer targetSha at publish time';
        run.finishedAt = new Date();
        await this.workflowRunRepo.save(run);

        await this.workflowArtifactRepo.delete({ runId });

        // Do NOT throw: superseding is expected. Converge-loop will proceed.
        return;
      }

      this.logger.log(
        `✓ Run ${runId} published successfully - workflow ${workflow.id}@${sha}`,
      );
      run.status = WorkflowStatus.SUCCESS;
      run.finishedAt = new Date();
      await this.workflowRunRepo.save(run);
      this.logger.log(`Run ${runId} marked as SUCCESS in database`);
    } catch (error) {
      this.logger.error(
        `✗ Pipeline run ${runId} failed for workflow ${workflow.id}@${sha}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        error instanceof Error ? error.stack : undefined,
      );

      run.status = WorkflowStatus.FAILED;
      run.error = error instanceof Error ? error.message : 'Unknown error';
      run.finishedAt = new Date();
      await this.workflowRunRepo.save(run);

      // Reflect the failure on the workflow itself - its status must track the
      // last run attempt. Without this, a fatal run (e.g. an errored scope)
      // leaves the workflow stuck at RUNNING since only atomicPublish clears it.
      // Best-effort: never mask the original error if this bookkeeping fails.
      try {
        await this.workflowService.setLastFailed(
          accountId,
          repositoryId,
          refId,
          runId,
        );
      } catch (statusError) {
        this.logger.warn(
          `Failed to mark workflow as failed for run ${runId}: ${
            statusError instanceof Error ? statusError.message : 'unknown error'
          }`,
        );
      }

      const deletedCount = await this.workflowArtifactRepo.delete({ runId });
      this.logger.debug(
        `Deleted ${deletedCount.affected || 0} artifacts for failed run ${runId}`,
      );

      // Hard failure: propagate so Bull can retry with backoff.
      throw error;
    } finally {
      this.logger.debug(`Step 6: Cleaning up workspace for run ${runId}`);
      await this.cleanup(archivePath, workspacePath);
      this.logger.log(`Pipeline run ${runId} cleanup completed`);
    }
  }

  /**
   * Fetches and extracts the repository archive.
   */
  private async fetchAndExtract(
    accountId: string,
    repositoryId: string,
    sha: string,
    githubToken: string,
    archivePath: string,
    workspacePath: string,
  ): Promise<void> {
    this.logger.debug(`Fetching archive for repo ${repositoryId}@${sha}`);

    // Resolve repositoryId to owner/repo from DB (scoped by accountId for safety)
    this.logger.debug(
      `Resolving repository metadata for repositoryId: ${repositoryId} (accountId=${accountId})`,
    );

    const repoMetadata = await this.repoMetadataRepo
      .createQueryBuilder('meta')
      .innerJoin('meta.repository', 'repo')
      .where('repo.id = :repoId', { repoId: repositoryId })
      .andWhere('repo.accountId = :accountId', {
        accountId,
      })
      .getOne();

    if (!repoMetadata) {
      throw new Error(
        `Repository metadata not found for accountId=${accountId}, repositoryId=${repositoryId}`,
      );
    }

    const owner = (repoMetadata as any).payload?.owner?.login;
    const repoName = (repoMetadata as any).payload?.name;

    if (!owner || !repoName) {
      throw new Error(
        `Invalid repository metadata for repositoryId ${repositoryId}: missing owner or name`,
      );
    }

    // Phase 3: prefer the lockfile-only fetch (Git Trees + Blobs API), which
    // materializes just the dependency manifests/lockfiles instead of the full
    // repository. Falls back to the full zipball on any failure so the proven
    // path stays a safety net and `scopeKey`s remain identical either way.
    //
    // Phase 5 reachability: call-analysis needs the FULL module source, not just
    // the lockfile. So after a successful lockfile-only fetch we check whether the
    // workspace holds a reachability-capable manifest (Go/Rust); only then do we
    // discard it and fetch the full archive. npm/PyPI/etc. keep the fast path -
    // the full-source cost is paid surgically, only by repos that can use it.
    if (lockfileOnlyFetchEnabled()) {
      try {
        const ok = await this.tryLockfileOnlyFetch(
          githubToken,
          owner,
          repoName,
          sha,
          workspacePath,
        );
        if (ok) {
          if (
            await this.shouldUpgradeToFullSource(workspacePath, owner, repoName)
          ) {
            this.logger.log(
              `Reachability: fetching full source for ${owner}/${repoName}@${sha}`,
            );
            await fs.rm(workspacePath, { force: true, recursive: true });
          } else {
            this.logger.debug(
              `Lockfile-only fetch succeeded for ${owner}/${repoName}@${sha}`,
            );
            return;
          }
        } else {
          this.logger.warn(
            `Lockfile-only fetch unavailable for ${owner}/${repoName}@${sha} (truncated tree); falling back to full archive`,
          );
        }
      } catch (error) {
        this.logger.warn(
          `Lockfile-only fetch failed for ${owner}/${repoName}@${sha}; falling back to full archive: ${
            error instanceof Error ? error.message : 'unknown error'
          }`,
        );
      }
    }

    const archiveUrl = `https://api.github.com/repos/${owner}/${repoName}/zipball/${sha}`;

    this.logger.debug(`Downloading archive to ${archivePath}`);
    await this.archiveService.downloadArchive(
      archiveUrl,
      githubToken,
      archivePath,
    );

    this.logger.debug(`Extracting archive to ${workspacePath}`);
    await this.archiveService.extractArchive(archivePath, workspacePath);

    this.logger.debug(
      `Archive fetched and extracted successfully for ${owner}/${repoName}@${sha}`,
    );
  }

  /**
   * Materializes a repository's manifests/lockfiles into the workspace via the
   * lockfile-only GitHub fetch.
   *
   * @returns `true` if the workspace was prepared; `false` if the tree was
   *   truncated and the caller must fall back to the full archive.
   */
  private async tryLockfileOnlyFetch(
    githubToken: string,
    owner: string,
    repoName: string,
    sha: string,
    workspacePath: string,
  ): Promise<boolean> {
    const snapshot = await this.githubService.fetchLockfileSnapshot(
      githubToken,
      owner,
      repoName,
      sha,
    );

    // A truncated tree means we cannot trust the file set to be complete.
    if (snapshot.truncated) return false;

    await fs.mkdir(workspacePath, { recursive: true });
    const rootAbs = path.resolve(workspacePath);

    for (const file of snapshot.files) {
      const targetPath = path.resolve(rootAbs, file.path);
      // Defensive path-traversal guard (tree paths are trusted, but cheap).
      if (
        targetPath !== rootAbs &&
        !targetPath.startsWith(rootAbs + path.sep)
      ) {
        this.logger.warn(`Skipping out-of-tree lockfile path: ${file.path}`);
        continue;
      }
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.writeFile(targetPath, file.content, 'utf8');
    }

    this.logger.debug(
      `Materialized ${snapshot.files.length} lockfile(s) for ${owner}/${repoName}@${sha}`,
    );
    return true;
  }

  /**
   * Whether to discard the lockfile-only workspace and fetch full source so a
   * reachability analyzer has the module source it needs.
   *
   * @remarks
   * Go/Rust (osv-scanner call-analysis) upgrade whenever a capable manifest is
   * present. npm/TS (cdxgen+atom) is an independent switch and is bounded to an
   * allowlist of repos, so a fleet-wide audit sync never pays the full-source +
   * atom cost on every repo.
   */
  private async shouldUpgradeToFullSource(
    workspacePath: string,
    owner: string,
    repoName: string,
  ): Promise<boolean> {
    if (
      reachabilityEnabled() &&
      (await this.hasAnyManifest(workspacePath, goRustReachabilityLockfiles()))
    ) {
      return true;
    }
    if (
      npmReachabilityEnabled() &&
      npmReachabilityRepoAllowed(`${owner}/${repoName}`) &&
      (await this.hasAnyManifest(workspacePath, npmReachabilityLockfiles()))
    ) {
      return true;
    }
    return false;
  }

  /**
   * Whether the workspace contains any of the given manifest basenames.
   */
  private async hasAnyManifest(
    workspacePath: string,
    basenames: string[],
  ): Promise<boolean> {
    if (!basenames.length) return false;
    const matches = await fg(
      basenames.map((b) => `**/${b}`),
      {
        absolute: true,
        cwd: workspacePath,
        dot: false,
        onlyFiles: true,
        suppressErrors: true,
      },
    ).catch(() => [] as string[]);
    return matches.length > 0;
  }

  /**
   * Executes all pipeline operations.
   *
   * @returns Array of artifact entities (not yet persisted)
   */
  private async executeOperations(
    workflowId: string,
    runId: string,
    sha: string,
    workspacePath: string,
  ): Promise<WorkflowArtifactEntity[]> {
    const artifacts: WorkflowArtifactEntity[] = [];

    // node_audit - detection must fully succeed before a run may converge.
    // A swallowed scope failure (e.g. a transient reconcile deadlock) used to
    // let the run publish and set lastSha while the scope's findings were left
    // stale, freezing their reachability verdicts permanently (the workflow
    // never re-audits once converged). So a scan error is now fatal: the run
    // fails, Bull retries it with backoff, and the workflow re-audits on a later
    // sync until every scope reconciles cleanly. Transient deadlocks are already
    // absorbed by the transaction retry in the reconcile path, so reaching this
    // throw means a scope genuinely could not be persisted.
    this.logger.debug(`Executing operation: node_audit`);
    const nodeAuditResult = await this.nodeAuditService.execute({
      runId,
      sha,
      snapshotRootPath: workspacePath,
      workflowId,
    });

    this.logger.log(
      `node_audit completed - ${nodeAuditResult.auditedScopes} scopes audited, ` +
        `${nodeAuditResult.skippedMissingLockScopes} skipped, ` +
        `${nodeAuditResult.erroredScopes} errored`,
    );

    if (nodeAuditResult.erroredScopes > 0) {
      throw new Error(
        `node_audit left ${nodeAuditResult.erroredScopes} scope(s) errored; ` +
          `failing run so it retries instead of converging on incomplete results`,
      );
    }

    return artifacts;
  }

  /**
   * Persists artifacts to the database.
   */
  private async persistArtifacts(
    artifacts: WorkflowArtifactEntity[],
  ): Promise<void> {
    if (artifacts.length === 0) return;
    await this.workflowArtifactRepo.save(artifacts);
    this.logger.log(`Persisted ${artifacts.length} artifacts`);
  }

  /**
   * Atomically publishes a run if it hasn't been superseded.
   */
  private async atomicPublish(
    accountId: string,
    repositoryId: string,
    refId: string,
    sha: string,
    runId: string,
  ): Promise<boolean> {
    this.logger.debug(`Attempting atomic publish for run ${runId}`);

    return await this.dataSource.transaction(async (manager) => {
      const workflow = await manager.findOne(WorkflowEntity, {
        lock: { mode: 'pessimistic_write' },
        where: { accountId, refId, repositoryId },
      });

      if (!workflow) {
        throw new Error(
          `Workflow not found for account=${accountId}, repo=${repositoryId}, ref=${refId}`,
        );
      }

      if (workflow.targetSha !== sha) {
        this.logger.log(
          `Run ${runId} superseded: targetSha changed from ${sha} to ${workflow.targetSha}`,
        );
        return false;
      }

      workflow.lastSha = sha;
      workflow.lastRunId = runId;
      workflow.lastSuccessRunId = runId;
      workflow.status = WorkflowStatus.SUCCESS;
      await manager.save(workflow);

      this.logger.log(`Run ${runId} published successfully`);
      return true;
    });
  }

  /**
   * Cleans up workspace and archive files.
   */
  private async cleanup(
    archivePath: string,
    workspacePath: string,
  ): Promise<void> {
    this.logger.debug(`Cleaning up ${workspacePath} and ${archivePath}`);

    try {
      await fs.rm(archivePath, { force: true });
    } catch (error) {
      this.logger.warn(
        `Failed to delete archive ${archivePath}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    await this.archiveService.cleanup(workspacePath);
  }
}

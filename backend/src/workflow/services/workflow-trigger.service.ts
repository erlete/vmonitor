import { GithubAccountEntity } from '@/github/entities/github-account.entity';
import { RepositoryBranchEntity } from '@/repository/entities/repository-branch.entity';
import { RepositoryEntity } from '@/repository/entities/repository.entity';
import { InjectQueue } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bull';
import type { WorkflowRunnerJob } from '../types/workflow-runner.types';
import { WorkflowService } from './workflow.service';

/**
 * Service responsible for triggering workflow runs.
 *
 * This service provides a clean interface for external modules (e.g., GitHub webhooks)
 * to trigger workflow processing without directly interacting with the queue or
 * workflow implementation details.
 */
@Injectable()
export class WorkflowTriggerService {
  private readonly logger = new Logger(WorkflowTriggerService.name);

  constructor(
    private readonly workflowService: WorkflowService,
    @InjectQueue('workflow') private readonly workflowQueue: Queue,
  ) {}

  /**
   * Triggers a workflow run for a specific account, repository, and branch.
   *
   * @remarks
   * Semantics (CI-like, "latest wins"):
   * - Always upserts targetSha for the workflow.
   * - Ensures there is at most one enqueued/active job per workflow (jobId=workflowId).
   * - If a job is already active/waiting/delayed, we do NOT enqueue another job.
   *   The running converge-loop will read targetSha and converge to the latest.
   *
   * @param account - GitHub account entity
   * @param repository - Repository entity
   * @param branch - Repository branch entity
   * @returns Promise<void>
   */
  async triggerWorkflowRun(
    account: GithubAccountEntity,
    repository: RepositoryEntity,
    branch: RepositoryBranchEntity,
  ): Promise<void> {
    this.logger.log(
      `Triggering workflow run for repository ${repository.ghFullName}, branch ${branch.fullRef}, SHA ${branch.headSha}`,
    );

    // Update target SHA (source of truth)
    const workflow = await this.workflowService.setTargetSha(
      account,
      repository,
      branch,
    );

    const workflowId = workflow.id;

    // Ensure a runner job exists (deduped by jobId=workflowId)
    const existing = await this.workflowQueue.getJob(workflowId);

    if (existing) {
      const state = await existing.getState();

      // If a job is already in-flight or pending, do not enqueue another.
      if (
        state === 'active' ||
        state === 'waiting' ||
        state === 'delayed' ||
        state === 'paused'
      ) {
        this.logger.debug(
          `Runner job already present for workflow ${workflowId} (state=${state}). targetSha updated; no new job enqueued.`,
        );
        return;
      }

      // If a job exists in a terminal state, attempt to remove it (best-effort).
      // In normal operation we use removeOnComplete/removeOnFail so this is rare.
      try {
        this.logger.debug(
          `Found existing runner job for workflow ${workflowId} in state=${state}. Removing it before enqueue.`,
        );
        await existing.remove();
      } catch (error) {
        this.logger.warn(
          `Failed to remove existing runner job for workflow ${workflowId}: ${
            error instanceof Error ? error.message : 'Unknown error'
          }`,
        );
      }
    }

    const job: WorkflowRunnerJob = {
      accountId: account.id,
      refId: branch.id,
      repositoryId: repository.id,
    };

    this.logger.debug(
      `Adding job to workflow queue with jobId=${workflowId}, attempts=3`,
    );

    const addedJob = await this.workflowQueue.add('run', job, {
      attempts: 3,
      backoff: { delay: 5000, type: 'exponential' },
      jobId: workflowId, // Dedupe: only one job per workflow
      removeOnComplete: true,
      removeOnFail: true,
    });

    this.logger.log(
      `Workflow run scheduled for workflow ${workflowId} (account=${account.id}, repo=${repository.id}, ref=${branch.id}, SHA=${branch.headSha}) - Bull job ID: ${addedJob.id}`,
    );
  }
}

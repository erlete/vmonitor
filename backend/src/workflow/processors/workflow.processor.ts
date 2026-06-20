import { Process, Processor } from '@nestjs/bull';
import { Logger, OnModuleInit } from '@nestjs/common';
import type { Job } from 'bull';
import { MAX_CONCURRENT_WORKFLOW_RUNS } from '../constants/limits.constants';
import { WorkflowRunnerService } from '../services/workflow-runner.service';
import type { WorkflowRunnerJob } from '../types/workflow-runner.types';

/**
 * Processor for workflow runner jobs.
 *
 * Executes the converge-loop for a given workflow identified by accountId,
 * repositoryId, and refId. Uses GitHub App installation token for authentication.
 */
@Processor('workflow')
export class WorkflowProcessor implements OnModuleInit {
  private readonly logger = new Logger(WorkflowProcessor.name);

  constructor(private readonly runnerService: WorkflowRunnerService) {}

  /**
   * Initializes the processor.
   *
   * @remarks
   * We intentionally avoid attaching queue event listeners here to prevent:
   * - duplicated logs across multiple module instances (dev/test/HMR)
   * - MaxListenersExceededWarning risks
   *
   * Bull provides useful lifecycle hooks, but per-job logs in the handler plus
   * centralized infra logging are typically sufficient.
   */
  async onModuleInit() {
    this.logger.log(
      `WorkflowProcessor initialized (concurrency=${MAX_CONCURRENT_WORKFLOW_RUNS})`,
    );
  }

  /**
   * Processes a workflow runner job.
   *
   * Executes the converge-loop pattern to process all pending SHAs for the
   * workflow. Job deduplication is enforced via jobId=workflowId at scheduling time.
   */
  @Process({ concurrency: MAX_CONCURRENT_WORKFLOW_RUNS, name: 'run' })
  async handleRun(job: Job<WorkflowRunnerJob>) {
    const { accountId, refId, repositoryId } = job.data;
    const startTime = Date.now();

    this.logger.log(
      `[Job ${job.id}] Starting workflow for account=${accountId}, repo=${repositoryId}, ref=${refId} (attempt ${
        job.attemptsMade + 1
      }/${job.opts.attempts || 1})`,
    );

    try {
      await this.runnerService.runConvergeLoop(accountId, repositoryId, refId);

      const duration = Date.now() - startTime;
      this.logger.log(
        `[Job ${job.id}] Completed successfully for account=${accountId}, repo=${repositoryId}, ref=${refId} (took ${duration}ms)`,
      );
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `[Job ${job.id}] Failed for account=${accountId}, repo=${repositoryId}, ref=${refId} after ${duration}ms: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        error instanceof Error ? error.stack : undefined,
      );
      this.logger.warn(
        `[Job ${job.id}] Will ${
          job.attemptsMade + 1 < (job.opts.attempts || 1)
            ? 'be retried'
            : 'not be retried (max attempts reached)'
        }`,
      );

      throw error;
    }
  }
}

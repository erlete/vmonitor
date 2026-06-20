import { GithubAccountEntity } from '@/github/entities/github-account.entity';
import { RepositoryBranchEntity } from '@/repository/entities/repository-branch.entity';
import { RepositoryEntity } from '@/repository/entities/repository.entity';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowEntity } from '../entities/workflow.entity';
import { WorkflowStatus } from '../enums/workflow-status.enum';

/**
 * Service for managing workflows.
 *
 * Handles CRUD operations and state management for workflows associated with
 * specific account:repository:branch combinations.
 */
@Injectable()
export class WorkflowService {
  private readonly logger = new Logger(WorkflowService.name);

  constructor(
    @InjectRepository(WorkflowEntity)
    private readonly workflowRepo: Repository<WorkflowEntity>,
  ) {}

  /**
   * Finds or creates a workflow for the given account, repository, and ref.
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @returns The workflow entity
   */
  async findOrCreate(
    account: GithubAccountEntity,
    repository: RepositoryEntity,
    branch: RepositoryBranchEntity,
  ): Promise<WorkflowEntity> {
    this.logger.debug(
      `Finding or creating workflow for repository ${repository.ghFullName}, branch ${branch.fullRef}`,
    );

    let workflow = await this.workflowRepo.findOne({
      where: {
        accountId: account.id,
        refId: branch.id,
        repositoryId: repository.id,
      },
    });

    if (!workflow) {
      this.logger.log(
        `Creating new workflow for repository ${repository.ghFullName}, branch ${branch.fullRef}`,
      );
      workflow = this.workflowRepo.create({
        accountId: account.id,
        lastFailedRunId: null,
        lastRunId: null,
        lastSha: null,
        lastSuccessRunId: null,
        refId: branch.id,
        repositoryId: repository.id,
        status: WorkflowStatus.WAITING,
        targetSha: null,
      });
      await this.workflowRepo.save(workflow);
    }

    return workflow;
  }

  /**
   * Updates the target SHA for a workflow to the branch's head SHA.
   *
   * Creates the workflow if it doesn't exist.
   *
   * @param account - GitHub account entity
   * @param repository - Repository entity
   * @param branch - Repository branch entity
   * @returns The updated workflow
   */
  async setTargetSha(
    account: GithubAccountEntity,
    repository: RepositoryEntity,
    branch: RepositoryBranchEntity,
  ): Promise<WorkflowEntity> {
    this.logger.debug(
      `Setting targetSha for repository ${repository.ghFullName}, branch ${branch.fullRef} to ${branch.headSha}`,
    );

    const workflow = await this.findOrCreate(account, repository, branch);

    workflow.targetSha = branch.headSha;
    if (workflow.status === WorkflowStatus.WAITING) {
      workflow.status = WorkflowStatus.QUEUED;
    }

    const updated = await this.workflowRepo.save(workflow);

    this.logger.log(
      `TargetSha updated for workflow ${workflow.id}: ${branch.headSha}`,
    );

    return updated;
  }

  /**
   * Gets a workflow by its unique identifiers.
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @returns The workflow or null if not found
   */
  async findByIdentifiers(
    accountId: string,
    repositoryId: string,
    refId: string,
  ): Promise<null | WorkflowEntity> {
    return this.workflowRepo.findOne({
      where: { accountId, refId, repositoryId },
    });
  }

  /**
   * Gets a workflow by ID.
   *
   * @param id - Workflow ID
   * @returns The workflow or null if not found
   */
  async findById(id: string): Promise<null | WorkflowEntity> {
    return this.workflowRepo.findOne({ where: { id } });
  }

  /**
   * Updates the workflow status and last processed SHA after a successful run.
   *
   * This is called atomically during the publish phase of a successful run.
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @param sha - The SHA that was successfully processed
   * @param runId - The run ID that produced the artifacts
   * @returns The updated workflow
   */
  async setLastSuccess(
    accountId: string,
    repositoryId: string,
    refId: string,
    sha: string,
    runId: string,
  ): Promise<WorkflowEntity> {
    this.logger.debug(
      `Setting lastSuccess for account=${accountId}, repo=${repositoryId}, ref=${refId} to SHA ${sha}, run ${runId}`,
    );

    const workflow = await this.workflowRepo.findOne({
      where: { accountId, refId, repositoryId },
    });

    if (!workflow) {
      throw new Error(
        `Workflow not found for account=${accountId}, repo=${repositoryId}, ref=${refId}`,
      );
    }

    workflow.lastSha = sha;
    workflow.lastRunId = runId;
    workflow.lastSuccessRunId = runId;
    workflow.status = WorkflowStatus.SUCCESS;

    const updated = await this.workflowRepo.save(workflow);

    this.logger.log(
      `LastSuccess updated for workflow ${workflow.id}: SHA ${sha}, run ${runId}`,
    );

    return updated;
  }

  /**
   * Updates the workflow status after a failed run.
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @param runId - The run ID that failed
   * @returns The updated workflow
   */
  async setLastFailed(
    accountId: string,
    repositoryId: string,
    refId: string,
    runId: string,
  ): Promise<WorkflowEntity> {
    this.logger.debug(
      `Setting lastFailed for account=${accountId}, repo=${repositoryId}, ref=${refId}, run ${runId}`,
    );

    const workflow = await this.workflowRepo.findOne({
      where: { accountId, refId, repositoryId },
    });

    if (!workflow) {
      throw new Error(
        `Workflow not found for account=${accountId}, repo=${repositoryId}, ref=${refId}`,
      );
    }

    workflow.lastRunId = runId;
    workflow.lastFailedRunId = runId;
    workflow.status = WorkflowStatus.FAILED;

    const updated = await this.workflowRepo.save(workflow);

    this.logger.log(
      `LastFailed updated for workflow ${workflow.id}: run ${runId}`,
    );

    return updated;
  }

  /**
   * Gets the target and last processed SHAs for a workflow.
   *
   * This is used by the runner to determine if processing is needed.
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @returns Object with targetSha and lastSha, or null if not found
   */
  async getShas(
    accountId: string,
    repositoryId: string,
    refId: string,
  ): Promise<{
    lastSha: null | string;
    targetSha: null | string;
  } | null> {
    const workflow = await this.workflowRepo.findOne({
      select: ['targetSha', 'lastSha'],
      where: { accountId, refId, repositoryId },
    });

    if (!workflow) {
      return null;
    }

    return {
      lastSha: workflow.lastSha,
      targetSha: workflow.targetSha,
    };
  }

  /**
   * Checks if processing is needed for a workflow.
   *
   * Processing is needed if:
   * - targetSha is not null
   * - targetSha differs from lastSha
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @returns True if processing is needed
   */
  async needsProcessing(
    accountId: string,
    repositoryId: string,
    refId: string,
  ): Promise<boolean> {
    const shas = await this.getShas(accountId, repositoryId, refId);

    if (!shas?.targetSha) {
      return false;
    }

    return shas.targetSha !== shas.lastSha;
  }

  /**
   * Updates the workflow status to RUNNING.
   *
   * @param accountId - GitHub account (installation) ID
   * @param repositoryId - Repository ID
   * @param refId - Repository branch/ref ID
   * @returns The updated workflow
   */
  async setRunning(
    accountId: string,
    repositoryId: string,
    refId: string,
  ): Promise<WorkflowEntity> {
    const workflow = await this.workflowRepo.findOne({
      where: { accountId, refId, repositoryId },
    });

    if (!workflow) {
      throw new Error(
        `Workflow not found for account=${accountId}, repo=${repositoryId}, ref=${refId}`,
      );
    }

    workflow.status = WorkflowStatus.RUNNING;
    return this.workflowRepo.save(workflow);
  }
}

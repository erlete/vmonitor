import { convertBytes, withFormat } from '@/lib/conversion';
import { RepositoryIgnoreChangeReason } from '@/repository/enums/repository-ignore-change-reason.enum';
import { RepositoryBranchStore } from '@/repository/stores/repository-branch.store';
import { RepositoryStore } from '@/repository/stores/repository.store';
import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { WorkflowTriggerService } from '../../workflow/services/workflow-trigger.service';
import { GithubAccountStore } from '../stores/github-account.store';
import type { GithubWebhookJob } from '../types/github-webhook.types';

/**
 * Type definition for the handler map used in the GitHub Webhook Processor.
 *
 * @remarks
 * Each key corresponds to a GitHub event name, mapping to an object that
 * contains a main handler function and an optional set of action-specific
 * handlers.
 */
type HandlerMap = Record<
  string,
  {
    actions?: Record<string, (ghAccountId: string, data: any) => Promise<void>>;
    handler: (job: Job<GithubWebhookJob>, data: any) => Promise<void>;
  }
>;

/**
 * GitHub Webhook Processor.
 *
 * Handles incoming GitHub webhook events and processes the supported ones
 * accordingly.
 */
@Processor('github-webhooks')
export class GithubWebhookProcessor {
  private readonly logger = new Logger(GithubWebhookProcessor.name);

  /**
   * Map of event handlers for different GitHub webhook events.
   */
  private readonly handlerMap: HandlerMap = {
    create: { handler: this.handleCreateEvent.bind(this) },
    delete: { handler: this.handleDeleteEvent.bind(this) },
    installation: {
      actions: {
        created: this.handleInstallationCreatedAction.bind(this),
        deleted: this.handleInstallationDeletedAction.bind(this),
        suspend: this.handleInstallationSuspendAction.bind(this),
        unsuspend: this.handleInstallationUnsuspendAction.bind(this),
      },
      handler: this.handleInstallationEvent.bind(this),
    },
    push: {
      handler: this.handlePushEvent.bind(this),
    },
    repository: {
      actions: {
        archived: this.handleArchiveRepositoryAction.bind(this),
        created: this.handleCreateRepositoryAction.bind(this),
        deleted: this.handleDeleteRepositoryAction.bind(this),
        edited: this.handleEditRepositoryAction.bind(this),
        renamed: this.handleRenameRepositoryAction.bind(this),
        unarchived: this.handleUnarchiveRepositoryAction.bind(this),
      },
      handler: this.handleRepositoryEvent.bind(this),
    },
  };

  constructor(
    private readonly repositoryStore: RepositoryStore,
    private readonly branchStore: RepositoryBranchStore,
    private readonly pipelineTriggerService: WorkflowTriggerService,
    private readonly githubInstallationStore: GithubAccountStore,
  ) {}

  // region Helpers

  /**
   * Handles a specific event for the GitHub Webhook.
   *
   * @param {Job<GithubWebhookJob>} job - The job containing the webhook event data.
   * @param {string} event - The GitHub event name.
   * @param {any} data - The parsed webhook payload.
   * @returns {Promise<void>}
   */
  private async handleEvent(
    job: Job<GithubWebhookJob>,
    event: string,
    data: any,
  ): Promise<void> {
    this.logger.debug(`[Job ${job.id}] Resolving handler for event: ${event}`);

    const eventHandler = this.handlerMap[event]?.handler;
    if (eventHandler) {
      await eventHandler(job, data);
      return;
    } else {
      this.logger.debug(
        `[Job ${job.id}] No handler available for event: ${event}`,
      );
    }
  }

  /**
   * Handles a specific action for a given GitHub event.
   *
   * @param {Job<GithubWebhookJob>} job - The job containing the webhook event data.
   * @param {string} event - The GitHub event name.
   * @param {string} action - The specific action to handle.
   * @param {string} ghAccountId - The GitHub account ID associated with the event.
   * @param {any} data - The parsed webhook payload.
   * @returns {Promise<void>}
   */
  private async handleAction(
    job: Job<GithubWebhookJob>,
    event: string,
    action: string,
    ghAccountId: string,
    data: any,
  ): Promise<void> {
    this.logger.debug(
      `[Job ${job.id}] [Event: ${event}] Resolving handler for action: ${action}`,
    );

    const actionHandler = this.handlerMap.installation.actions?.[action];
    if (actionHandler) {
      await actionHandler(ghAccountId, data);
    } else {
      this.logger.debug(
        `[Job ${job.id}] [Event: ${event}] No handler available for action: ${action}`,
      );
    }
  }

  // region Delivery

  /**
   * Main handler for Webhook Delivery jobs.
   *
   * @remarks
   * This method processes incoming GitHub webhook events by parsing the
   * payload and delegating to specific event handlers based on the event type.
   * It should not try to determine the ID of the issuer user/organization
   * account connected via app installation. Instead, it should delegate that
   * responsability to the corresponding event handlers, which are specific to
   * the payload structure of each event.
   *
   * @param {Job<GithubWebhookJob>} job - The job containing the webhook event data.
   * @returns {Promise<void>}
   */
  @Process('delivery')
  async handle(job: Job<GithubWebhookJob>): Promise<void> {
    const { eventName, payload } = job.data;
    this.logger.log(
      `[Job ${job.id}] Processing (event: ${eventName}, ${withFormat(convertBytes(JSON.stringify(job.data).length))} payload)`,
    );

    // Attempt to parse event payload (variable depending on event type):
    let data: unknown;
    try {
      data = JSON.parse(payload);
      this.logger.debug(`[Job ${job.id}] Parsed payload successfully`);
    } catch (error) {
      this.logger.error(
        `[Job ${job.id}] Failed to parse webhook payload: ${error.message}`,
        error.stack,
      );
      throw error;
    }

    this.handleEvent(job, eventName, data);
  }

  // region Event Handlers

  /**
   * Handles 'installation' event from GitHub Webhooks.
   *
   * @param {any} data - The parsed webhook payload.
   * @returns {Promise<void>}
   */
  private async handleInstallationEvent(
    job: Job<GithubWebhookJob>,
    data: any,
  ): Promise<void> {
    this.logger.debug(`[Job ${job.id}] [Event: installation] Processing`);

    const ghAccountId = data.installation.account.id;
    const action = data.action;

    this.handleAction(job, 'installation', action, ghAccountId, data);
  }

  /**
   * Handles 'repositories' event from GitHub Webhooks.
   *
   * @param {any} data - The parsed webhook payload.
   * @returns {Promise<void>}
   */
  private async handleRepositoryEvent(
    job: Job<GithubWebhookJob>,
    data: any,
  ): Promise<void> {
    this.logger.debug(`[Job ${job.id}] [Event: repository] Processing`);

    const ghAccountId = data.organization.id;
    const action = data.action;
    const repository = data.repository;

    this.handleAction(job, 'repository', action, ghAccountId, repository);
  }

  /**
   * Handles 'push' event from GitHub Webhooks.
   *
   * @param job - Bull job containing webhook data
   * @param data - Parsed webhook payload
   * @returns Promise<void>
   */
  private async handlePushEvent(
    job: Job<GithubWebhookJob>,
    data: any,
  ): Promise<void> {
    this.logger.debug(`[Job ${job.id}] [Event: push] Processing`);

    const ghAccountId = String(
      data.organization?.id || data.installation?.account?.id,
    );
    const repository = data.repository;
    const ref = data.ref;
    const after = data.after;

    this.logger.log(`Push to ${repository?.name || 'unknown'} - ref: ${ref}`);
    this.logger.debug(`Repository ID: ${repository?.id}`);
    this.logger.debug(`Installation ID: ${ghAccountId}`);
    this.logger.debug(`Commit SHA: ${after}`);
    this.logger.debug(`Number of commits: ${data.commits?.length || 0}`);

    if (!repository?.id) {
      this.logger.warn(
        '[Job ${job.id}] Push event missing repository ID, skipping',
      );
      return;
    }

    if (!ghAccountId) {
      this.logger.warn(
        `[Job ${job.id}] Push event missing installation ID, skipping`,
      );
      return;
    }

    if (!ref) {
      this.logger.warn(`[Job ${job.id}] Push event missing ref, skipping`);
      return;
    }

    if (!ref.startsWith('refs/heads/')) {
      this.logger.debug(
        `[Job ${job.id}] Push event ref is not a branch (${ref}), skipping workflow trigger`,
      );
      return;
    }

    if (!after) {
      this.logger.warn(
        `[Job ${job.id}] Push event missing commit SHA, skipping`,
      );
      return;
    }

    try {
      // Upsert repository with metadata from webhook payload
      const repoEntity = await this.repositoryStore.upsert(
        ghAccountId,
        repository,
      );

      // Update branch headSha
      await this.branchStore.touchFromPush({
        fullRef: ref,
        headSha: after,
        repositoryId: repoEntity.id,
      });

      // Resolve entities needed for workflow trigger
      const account =
        await this.githubInstallationStore.getByGhAccountId(ghAccountId);
      if (!account) {
        this.logger.error(
          `[Job ${job.id}] GitHub account not found for ghAccountId=${ghAccountId}, cannot trigger workflow`,
        );
        return;
      }

      const branch = await this.branchStore.findByRepositoryAndRef(
        repoEntity.id,
        ref,
      );

      if (!branch) {
        this.logger.error(
          `[Job ${job.id}] Branch not found for repository ${repoEntity.ghFullName}, ref ${ref}`,
        );
        return;
      }

      // Trigger workflow with entity objects
      await this.pipelineTriggerService.triggerWorkflowRun(
        account,
        repoEntity,
        branch,
      );

      this.logger.log(
        `[Job ${job.id}] Push event processed successfully for repository ${repository.name}`,
      );
    } catch (error: any) {
      this.logger.error(
        `[Job ${job.id}] Error handling push event for repository ${repository?.name}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles 'create' event from GitHub Webhooks.
   *
   * @param job - Bull job containing webhook data
   * @param data - Parsed webhook payload
   * @returns Promise<void>
   */
  private async handleCreateEvent(
    job: Job<GithubWebhookJob>,
    data: any,
  ): Promise<void> {
    // Only branches
    if (data?.ref_type !== 'branch') {
      this.logger.debug(
        `[Job ${job.id}] Create event is not for a branch, skipping`,
      );
      return;
    }

    const repository = data.repository;
    const ghAccountId = String(
      data.installation?.account?.id || data.organization?.id,
    );

    if (!repository?.id) {
      this.logger.warn(
        `[Job ${job.id}] Create event missing repository ID, skipping`,
      );
      return;
    }

    if (!ghAccountId) {
      this.logger.warn(
        `[Job ${job.id}] Create event missing account ID, skipping`,
      );
      return;
    }

    const refName = String(data.ref); // e.g. "feature/x"
    const fullRef = `refs/heads/${refName}`;

    try {
      // Ensure repo exists and get internal ID
      const repoEntity = await this.repositoryStore.upsert(
        ghAccountId,
        repository,
      );

      await this.branchStore.touchFromCreate({
        fullRef,
        name: refName,
        repositoryId: repoEntity.id,
      });

      this.logger.log(
        `[Job ${job.id}] Created branch ${fullRef} for repository ${repoEntity.ghFullName}`,
      );
    } catch (error: any) {
      this.logger.error(
        `[Job ${job.id}] Error handling create event: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles 'delete' event from GitHub Webhooks.
   *
   * @param job - Bull job containing webhook data
   * @param data - Parsed webhook payload
   * @returns Promise<void>
   */
  private async handleDeleteEvent(
    job: Job<GithubWebhookJob>,
    data: any,
  ): Promise<void> {
    if (data?.ref_type !== 'branch') {
      this.logger.debug(
        `[Job ${job.id}] Delete event is not for a branch, skipping`,
      );
      return;
    }

    const repository = data.repository;
    const ghAccountId = String(
      data.installation?.account?.id || data.organization?.id,
    );

    if (!repository?.id) {
      this.logger.warn(
        `[Job ${job.id}] Delete event missing repository ID, skipping`,
      );
      return;
    }

    if (!ghAccountId) {
      this.logger.warn(
        `[Job ${job.id}] Delete event missing account ID, skipping`,
      );
      return;
    }

    const refName = String(data.ref);
    const fullRef = `refs/heads/${refName}`;

    try {
      const repoEntity = await this.repositoryStore.upsert(
        ghAccountId,
        repository,
      );

      await this.branchStore.softDelete({
        fullRef,
        repositoryId: repoEntity.id,
      });

      this.logger.log(
        `[Job ${job.id}] Deleted branch ${fullRef} for repository ${repoEntity.ghFullName}`,
      );
    } catch (error: any) {
      this.logger.error(
        `[Job ${job.id}] Error handling delete event: ${error.message}`,
        error.stack,
      );
    }
  }

  // region Action Handlers

  /**
   * Handles deletion of an installation.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} data - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleInstallationDeletedAction(
    ghAccountId: string,
    data: any,
  ): Promise<void> {
    const {
      app_id: ghAppId,
      app_slug: ghAppKey,
      id: ghAppInstallationId,
    } = data.installation;
    const { login: ghAccountLogin, type: ghAccountType } =
      data.installation.account;

    this.logger.log(
      `Handling account ${ghAccountLogin} (ID: ${ghAccountId}) deletion`,
    );

    try {
      await this.githubInstallationStore.upsertAccount({
        ghAccountId,
        ghAccountLogin,
        ghAccountType,
        ghAppId,
        ghAppInstallationId,
        ghAppKey,
        isActive: false,
      });

      this.logger.log(
        `Installation ${ghAccountLogin} (ID: ${ghAccountId}) upserted successfully`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling deletion of installation ${ghAccountLogin}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles creation of an installation.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} data - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleInstallationCreatedAction(
    ghAccountId: string,
    data: any,
  ): Promise<void> {
    const {
      app_id: ghAppId,
      app_slug: ghAppKey,
      id: ghAppInstallationId,
    } = data.installation;
    const { login: ghAccountLogin, type: ghAccountType } =
      data.installation.account;

    this.logger.log(
      `Handling account ${ghAccountLogin} (ID: ${ghAccountId}) creation`,
    );

    try {
      await this.githubInstallationStore.upsertAccount({
        ghAccountId,
        ghAccountLogin,
        ghAccountType,
        ghAppId,
        ghAppInstallationId,
        ghAppKey,
        isActive: true,
      });

      this.logger.log(
        `Installation ${ghAccountLogin} (ID: ${ghAccountId}) upserted successfully`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling creation of installation ${ghAccountLogin}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles suspension of an installation.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} data - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleInstallationSuspendAction(
    ghAccountId: string,
    data: any,
  ): Promise<void> {
    const {
      app_id: ghAppId,
      app_slug: ghAppKey,
      id: ghAppInstallationId,
    } = data.installation;
    const { login: ghAccountLogin, type: ghAccountType } =
      data.installation.account;

    this.logger.log(
      `Handling account ${ghAccountLogin} (ID: ${ghAccountId}) suspension`,
    );

    try {
      await this.githubInstallationStore.upsertAccount({
        ghAccountId,
        ghAccountLogin,
        ghAccountType,
        ghAppId,
        ghAppInstallationId,
        ghAppKey,
        isActive: false,
      });

      this.logger.log(
        `Installation ${ghAccountLogin} (ID: ${ghAccountId}) upserted successfully`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling suspension of installation ${ghAccountLogin}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles unsuspension of an installation.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} data - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleInstallationUnsuspendAction(
    ghAccountId: string,
    data: any,
  ): Promise<void> {
    const {
      app_id: ghAppId,
      app_slug: ghAppKey,
      id: ghAppInstallationId,
    } = data.installation;
    const { login: ghAccountLogin, type: ghAccountType } =
      data.installation.account;

    this.logger.log(
      `Handling account ${ghAccountLogin} (ID: ${ghAccountId}) unsuspension`,
    );

    try {
      await this.githubInstallationStore.upsertAccount({
        ghAccountId,
        ghAccountLogin,
        ghAccountType,
        ghAppId,
        ghAppInstallationId,
        ghAppKey,
        isActive: true,
      });

      this.logger.log(
        `Installation ${ghAccountLogin} (ID: ${ghAccountId}) upserted successfully`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling unsuspension of installation ${ghAccountLogin}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles creation of a new repository record.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} repository - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleCreateRepositoryAction(
    ghAccountId: string,
    repository: any,
  ): Promise<void> {
    this.logger.log(
      `Handling repository ${repository.name} (ID: ${repository.id}) creation`,
    );

    try {
      await this.repositoryStore.upsert(ghAccountId, repository);

      this.logger.log(
        `Repository ${repository.name} (ID: ${repository.id}) upserted successfully`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling creation of repository ${repository.name}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles renaming of an existing repository.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} repository - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleRenameRepositoryAction(
    ghAccountId: string,
    repository: any,
  ): Promise<void> {
    this.logger.log(
      `Handling repository ${repository.name} (ID: ${repository.id}) rename`,
    );

    try {
      await this.repositoryStore.upsert(ghAccountId, repository);

      this.logger.log(
        `Repository ${repository.name} (ID: ${repository.id}) rename handled successfully`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling rename of repository ${repository.name}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles editing of an existing repository.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} repository - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleEditRepositoryAction(
    ghAccountId: string,
    repository: any,
  ): Promise<void> {
    const repoEntity = await this.repositoryStore.upsert(
      ghAccountId,
      repository,
    );

    if (repository?.default_branch) {
      await this.branchStore.touchDefaultBranch({
        defaultBranchName: String(repository.default_branch),
        repositoryId: repoEntity.id,
      });
    }
  }

  /**
   * Handles deletion of a repository record.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} repository - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleDeleteRepositoryAction(
    ghAccountId: string,
    repository: any,
  ): Promise<void> {
    // @TODO: Implement soft-delete with final ignore:
    this.logger.log(
      `Handling repository ${repository.name} (ID: ${repository.id}) deletion`,
    );

    if (!repository?.id) {
      this.logger.warn('Delete event missing repository ID, skipping');
      return;
    }

    try {
      const deleted = await this.repositoryStore.softDeleteByKey(
        ghAccountId,
        String(repository.id),
      );

      if (!deleted) {
        this.logger.log(
          `Repository ${repository.name} does not exist in database, skipping deletion`,
        );
        return;
      }

      this.logger.log(
        `Repository ${repository.name} deleted successfully from database`,
      );
    } catch (error: any) {
      this.logger.error(
        `Error handling deletion of repository ${repository?.name}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles archiving of a repository.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} repository - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleArchiveRepositoryAction(
    ghAccountId: string,
    repository: any,
  ): Promise<void> {
    this.logger.log(
      `Handling repository ${repository.name} (ID: ${repository.id}) archive`,
    );

    const result = await this.repositoryStore.setIgnoredByKey(
      ghAccountId,
      String(repository.id),
      true,
      RepositoryIgnoreChangeReason.ARCHIVED,
    );

    if (result) {
      this.logger.log(
        `Repository ${repository.name} ignored in database due to archive`,
      );
    } else {
      this.logger.log(
        `Repository ${repository.name} archive did not change ignored status`,
      );
    }

    return;
  }

  /**
   * Handles unarchiving of a repository.
   *
   * @param {string} ghAccountId - GitHub installation ID.
   * @param {any} repository - The GitHub repository data from the webhook payload.
   * @returns {Promise<void>}
   */
  private async handleUnarchiveRepositoryAction(
    ghAccountId: string,
    repository: any,
  ): Promise<void> {
    this.logger.log(
      `Handling repository ${repository.name} (ID: ${repository.id}) unarchive`,
    );

    const result = await this.repositoryStore.setIgnoredByKey(
      ghAccountId,
      String(repository.id),
      false,
      RepositoryIgnoreChangeReason.UNARCHIVED,
    );

    if (result) {
      this.logger.log(
        `Repository ${repository.name} unarchived in database, ignored status updated`,
      );
    } else {
      this.logger.log(
        `Repository ${repository.name} unarchive did not change ignored status`,
      );
    }

    return;
  }
}

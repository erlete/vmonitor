/**
 * Job data for triggering a workflow runner.
 */
export interface WorkflowRunnerJob {
  /** GitHub account (installation) ID */
  accountId: string;
  /** Repository ID */
  repositoryId: string;
  /** Repository branch/ref ID */
  refId: string;
}

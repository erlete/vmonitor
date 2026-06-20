/**
 * Status of an workflow or workflow run.
 *
 * @remarks
 * - WAITING: The workflow is waiting to start.
 * - QUEUED: The workflow is queued for processing.
 * - RUNNING: The workflow is currently being processed.
 * - SUCCESS: The workflow has completed successfully.
 * - FAILED: The workflow has completed with errors.
 */
export enum WorkflowStatus {
  WAITING = 'waiting',
  QUEUED = 'queued',
  RUNNING = 'running',
  SUCCESS = 'success',
  FAILED = 'failed',
}

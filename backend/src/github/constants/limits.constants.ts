/**
 * Maximum number of attempts for processing a GitHub webhook job.
 *
 * @default 10
 */
export const MAX_JOB_ATTEMPTS = 10;

/**
 * Backoff strategy for retrying failed GitHub webhook jobs.
 */
export const JOB_BACKOFF = {
  delay: 2_000,
  type: 'exponential',
};

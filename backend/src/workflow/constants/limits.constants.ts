/**
 * Maximum number of concurrent workflow pipeline runs across the entire system.
 *
 * @remarks
 * Controls the global concurrency limit for ALL workflow pipeline executions,
 * regardless of trigger source (sync, webhook, manual, etc.). This prevents
 * system overload when processing many repositories simultaneously.
 *
 * @default 5
 */
export const MAX_CONCURRENT_WORKFLOW_RUNS = 16;

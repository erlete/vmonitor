import type { RepositoryArchiveLimits } from '../types/repository-archive-limits.types';

/**
 * Default limits for repository archive extraction.
 *
 * @see {RepositoryArchiveLimits} for type definition.
 */
export const REPOSITORY_ARCHIVE_LIMITS: RepositoryArchiveLimits = {
  maxArchiveBytes: 200 * 1024 * 1024,
  maxExtractedBytes: 500 * 1024 * 1024,
  maxExtractionTimeMs: 120 * 1000,
  maxFileCount: 10000,
};

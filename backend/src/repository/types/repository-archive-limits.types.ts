/**
 * Configuration limits for repository archive extraction.
 *
 * @see {REPOSITORY_ARCHIVE_LIMITS} for value definition.
 */
export interface RepositoryArchiveLimits {
  /** Maximum archive size in bytes */
  maxArchiveBytes: number;

  /** Maximum extracted size in bytes */
  maxExtractedBytes: number;

  /** Maximum number of files in archive */
  maxFileCount: number;

  /** Maximum extraction time in milliseconds */
  maxExtractionTimeMs: number;
}

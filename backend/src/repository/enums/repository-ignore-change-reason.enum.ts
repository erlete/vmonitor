/**
 * Enum representing reasons for ignoring a repository.
 *
 * @remarks
 * - ARCHIVED: The repository is archived on GitHub.
 * - UNARCHIVED: The repository has been unarchived on GitHub.
 * - DISABLED: The repository is disabled or inaccessible.
 * - ENABLED: The repository has been re-enabled or made accessible.
 * - MANUAL: The repository has been manually marked as ignored by a user.
 * - DELETED: The repository has been soft deleted.
 * - NO_BRANCHES: The repository has no active branches remaining.
 */
export enum RepositoryIgnoreChangeReason {
  ARCHIVED = 'ARCHIVED',
  UNARCHIVED = 'UNARCHIVED',
  DISABLED = 'DISABLED',
  ENABLED = 'ENABLED',
  MANUAL = 'MANUAL',
  DELETED = 'DELETED',
  NO_BRANCHES = 'NO_BRANCHES',
}

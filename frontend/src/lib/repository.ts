/**
 * Maps a repository's backend `ignoreReason` to a human-readable label.
 */
export function repositoryIgnoreChangeReasonToString(
  reason?: null | string,
): string {
  switch (reason) {
    case 'archived':
      return 'Archived';
    case 'fork':
      return 'Fork';
    case 'manual':
      return 'Manual';
    case 'other':
      return 'Other';
    case 'private':
      return 'Private';
    case null:
    case undefined:
      return 'Not ignored';
    default:
      return 'Unknown';
  }
}

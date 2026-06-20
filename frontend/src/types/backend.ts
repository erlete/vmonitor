import { components } from '@/lib/backend/openapi';
import { GithubRepositoryMetadata } from '@/lib/backend/types';

/**
 * Shorthand for Backend DTO types documented via OpenAPI.
 */
export type BackendDto = components['schemas'];

// region Extended Types

/**
 * Representation of a repository with extended metadata.
 *
 * @remarks
 * This type is required since GitHubRepositoryMetadata is not part of the
 * OpenAPI schema and thus not included in BackendDto['RepositoryLongDto'].
 */
export type RepositoryLong = BackendDto['RepositoryDto'] & {
  metadata: GithubRepositoryMetadata;
};

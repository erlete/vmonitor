import { GithubRepositoryMetadata } from '@/github/types/github-repository.types';
import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  Relation,
} from 'typeorm';
import { RepositoryEntity } from './repository.entity';

/**
 * Repository metadata entity.
 *
 * This entity stores raw GitHub metadata for a repository in JSON format. It
 * is linked to RepositoryEntity via a one-to-one relationship.
 *
 * @remarks
 * This entity is separate from RepositoryEntity to optimize queries and reduce
 * unnecessary data from being loaded when not needed.
 */
@Entity({ name: 'repository_metadata' })
export class RepositoryMetadataEntity {
  /**
   * PK + FK to RepositoryEntity.
   */
  @PrimaryColumn({ name: 'repository_id', type: 'uuid' })
  repositoryId: string;

  /**
   * Relation to the Repository entity.
   */
  @OneToOne(() => RepositoryEntity, (r) => r.metadata, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'repository_id' })
  repository: Relation<RepositoryEntity>;

  /**
   * Raw metadata payload as received from GitHub API.
   */
  @Column({ name: 'payload', type: 'jsonb' })
  payload: GithubRepositoryMetadata;
}

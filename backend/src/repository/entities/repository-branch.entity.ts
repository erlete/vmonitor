import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
  UpdateDateColumn,
} from 'typeorm';
import { RepositoryEntity } from './repository.entity';

/**
 * Repository Branch entity.
 *
 * This entity is responsible for storing all information related to a
 * repository branch set, filtering only by real branches and not tags or
 * other branch-like data.
 */
@Entity({ name: 'repository_branch' })
@Check(`full_ref LIKE 'refs/heads/%'`)
@Index(['repositoryId', 'fullRef'], {
  unique: true,
})
@Index(['repositoryId', 'deletedAt'])
@Index(['repositoryId', 'name'])
export class RepositoryBranchEntity {
  // region Pure Props

  /**
   * Primary key ID (internal).
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * Repository FK.
   */
  @Index()
  @Column({ name: 'repository_id', type: 'uuid' })
  repositoryId: string;

  /**
   * Branch short name.
   *
   * @remarks
   * This is redundant with `fullRef` but kept intentionally for convenience
   * and query ergonomics.
   */
  @Column({ length: 256, name: 'name', type: 'varchar' })
  name: string;

  /**
   * Branch full ref.
   *
   * @remarks
   * A DB check constraint enforces the `refs/heads/*` prefix.
   */
  @Column({ length: 512, name: 'full_ref', type: 'varchar' })
  fullRef: string;

  /**
   * Branch head commit SHA.
   *
   * @remarks
   * Nullable because branch creation may be observed without an immediate head
   * SHA, depending on the event payload and processing order.
   */
  @Column({ name: 'head_sha', nullable: true, type: 'text' })
  headSha: null | string;

  /**
   * Whether this is the repository's default branch.
   */
  @Column({ default: false, name: 'is_default', type: 'boolean' })
  isDefault: boolean;

  /**
   * Last time this branch was observed (webhook or reconciliation).
   *
   * Used to detect drift/staleness and to support periodic reconciliation.
   */
  @Column({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'last_seen_at',
    type: 'timestamptz',
  })
  lastSeenAt: Date;

  /**
   * Timestamp of row creation.
   */
  @CreateDateColumn({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;

  /**
   * Timestamp of row update.
   */
  @UpdateDateColumn({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt: Date;

  /**
   * Soft-delete timestamp.
   *
   * Used to represent branch deletions and rename flows (old branch deleted,
   * new branch created). Active branches are those with `deletedAt IS NULL`.
   */
  @DeleteDateColumn({
    name: 'deleted_at',
    nullable: true,
    type: 'timestamptz',
  })
  deletedAt: Date | null;

  // region Relations

  /**
   * Owning repository.
   */
  @ManyToOne(() => RepositoryEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'repository_id' })
  repository: Relation<RepositoryEntity>;
}

import { GithubAccountEntity } from '@/github/entities/github-account.entity';
import { RepositoryBranchEntity } from '@/repository/entities/repository-branch.entity';
import { RepositoryEntity } from '@/repository/entities/repository.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  Relation,
  UpdateDateColumn,
} from 'typeorm';
import { WorkflowStatus } from '../enums/workflow-status.enum';
import { WorkflowRunEntity } from './workflow-run.entity';

/**
 * Entity representing a workflow.
 *
 * @remarks
 * This entity maps to the 'workflow' table in the database and contains
 * information about workflows associated with GitHub accounts, repositories,
 * and branches. Each workflow is strictly tied to a specific
 * account:repository:branch combination, and tracks its status through the
 * commits processed in that context. When a new commit is detected for the
 * associated branch, the workflow's target SHA is updated to reflect the
 * latest commit that needs processing. As a result, a job is also started, and
 * when completed, successfully or not, the last processed SHA is updated
 * accordingly.
 *
 * @see {@link WorkflowRunEntity} for details on individual workflow runs.
 */
@Entity({ name: 'workflow' })
@Index(['accountId', 'repositoryId', 'refId'], { unique: true })
export class WorkflowEntity {
  // region Identification

  /**
   * Unique identifier for the workflow.
   */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  /**
   * FK for GitHubAccountEntity.
   */
  @ManyToOne(() => GithubAccountEntity, (account) => account.workflows)
  @JoinColumn({ name: 'account_id' })
  account: Relation<GithubAccountEntity>;

  @Index()
  @Column({ name: 'account_id', type: 'uuid' })
  accountId: string;

  /**
   * FK for RepositoryEntity.
   */
  @ManyToOne(() => RepositoryEntity)
  @JoinColumn({ name: 'repository_id' })
  repository: Relation<RepositoryEntity>;

  @Index()
  @Column({ name: 'repository_id', type: 'uuid' })
  repositoryId: string;

  /**
   * FK for RepositoryBranchEntity.
   */
  @OneToOne(() => RepositoryBranchEntity)
  @JoinColumn({ name: 'ref_id' })
  ref: Relation<RepositoryBranchEntity>;

  @Index()
  @Column({ name: 'ref_id', type: 'uuid' })
  refId: string;

  // region Status

  /**
   * Current status of the workflow.
   *
   * @remarks
   * This status matches the status of the last run attempt.
   */
  @Column({
    default: WorkflowStatus.WAITING,
    enum: WorkflowStatus,
    name: 'status',
    type: 'enum',
  })
  status: WorkflowStatus;

  /**
   * Newest SHA that should be processed for this environment.
   *
   * @remarks
   * Set by push webhook handler. Null means no target commit has been set yet
   * for the environment at this account:repo:ref.
   */
  @Column({ name: 'target_sha', nullable: true, type: 'text' })
  targetSha: null | string;

  /**
   * Last SHA that was processed for this environment.
   *
   * @remarks
   * Null means no processing has occurred yet. In every case, this SHA is
   * guaranteed to be less than or equal to `targetSha` in commit history. If
   * it is lower, the reason must be that the status is "queued" or "running".
   * It aims to match the targetSha both the status is "failed" or "completed".
   */
  @Column({ name: 'last_sha', nullable: true, type: 'text' })
  lastSha: null | string;

  // region References

  /**
   * All runs associated with this workflow.
   */
  @OneToMany(() => WorkflowRunEntity, (run) => run.workflow)
  runs: Relation<WorkflowRunEntity[]>;

  /**
   * Identifier of the last run for this workflow.
   */
  @Index()
  @Column({ name: 'last_run_id', nullable: true, type: 'uuid' })
  lastRunId: null | string;

  /**
   * The last run for this workflow.
   */
  @OneToOne(() => WorkflowRunEntity, { nullable: true })
  @JoinColumn({ name: 'last_run_id' })
  lastRun: null | Relation<WorkflowRunEntity>;

  /**
   * Identifier of the last successful run for this workflow.
   */
  @Index()
  @Column({ name: 'last_success_run_id', nullable: true, type: 'uuid' })
  lastSuccessRunId: null | string;

  /**
   * The last successful run for this workflow.
   */
  @OneToOne(() => WorkflowRunEntity, { nullable: true })
  @JoinColumn({ name: 'last_success_run_id' })
  lastSuccessRun: null | Relation<WorkflowRunEntity>;

  /**
   * Identifier of the last failed run for this workflow.
   */
  @Index()
  @Column({ name: 'last_failed_run_id', nullable: true, type: 'uuid' })
  lastFailedRunId: null | string;

  /**
   * The last failed run for this workflow.
   */
  @OneToOne(() => WorkflowRunEntity, { nullable: true })
  @JoinColumn({ name: 'last_failed_run_id' })
  lastFailedRun: null | Relation<WorkflowRunEntity>;

  // region Meta

  /**
   * Timestamp of creation of the workflow.
   */
  @CreateDateColumn({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;

  /**
   * Timestamp of last update of the workflow.
   */
  @UpdateDateColumn({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt: Date;
}

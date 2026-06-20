import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Relation,
} from 'typeorm';
import { WorkflowStatus } from '../enums/workflow-status.enum';
import { WorkflowArtifactEntity } from './workflow-artifact.entity';
import { WorkflowEntity } from './workflow.entity';

/**
 * Entity representing a workflow run.
 *
 * @remarks
 * This entity maps to the 'workflow_run' table in the database and contains
 * information about individual runs of a workflow. Each run is associated
 * with a specific commit SHA and tracks its status, error messages (if any),
 * and timestamps for when the run started and finished.
 *
 * @see {@link WorkflowEntity} for details on the overall workflow.
 */
@Entity({ name: 'workflow_run' })
export class WorkflowRunEntity {
  // region Identification

  /**
   * Unique identifier for the workflow run.
   */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  /**
   * Newest SHA that should be processed for this environment.
   *
   * Set by push webhook handler. Null means no target commit has been set yet
   * for the environment at this account:repo:ref.
   */
  @Column({ name: 'sha', nullable: true, type: 'text' })
  sha: null | string;

  /**
   * FK to the parent workflow.
   */
  @Column({ name: 'workflow_id', type: 'uuid' })
  @Index()
  workflowId: string;

  /**
   * Workflow that generated this run.
   */
  @ManyToOne(() => WorkflowEntity, (workflow) => workflow.runs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workflow_id' })
  workflow: Relation<WorkflowEntity>;

  // region Status

  /**
   * Current status of the workflow RUN.
   */
  @Column({
    default: WorkflowStatus.WAITING,
    enum: WorkflowStatus,
    name: 'status',
    type: 'enum',
  })
  status: WorkflowStatus;

  /**
   * Error message, present if the run failed.
   */
  @Column({ name: 'error', nullable: true, type: 'text' })
  error: null | string;

  // region Data

  /**
   * Artifacts generated during this workflow run.
   */
  @OneToMany(() => WorkflowArtifactEntity, (artifact) => artifact.run)
  artifacts: WorkflowArtifactEntity[];

  // region Meta

  /**
   * Timestamp of run start.
   *
   * @remarks
   * Null if the run has not started yet.
   */
  @Column({
    name: 'started_at',
    nullable: true,
    type: 'timestamptz',
  })
  startedAt: Date | null;

  /**
   * Timestamp of run finish.
   *
   * @remarks
   * Null if the run is still in progress.
   */
  @Column({
    name: 'finished_at',
    nullable: true,
    type: 'timestamptz',
  })
  finishedAt: Date | null;

  /**
   * Timestamp of run creation.
   *
   * @remarks
   * This does not indicate when the run started, but when it was created in
   * the system.
   */
  @CreateDateColumn({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;
}

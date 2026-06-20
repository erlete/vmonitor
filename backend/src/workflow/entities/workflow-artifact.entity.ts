import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
} from 'typeorm';
import { WorkflowArtifactTypeEnum } from '../enums/workflow-artifact-type.enum';
import { WorkflowArtifactPayload } from '../types/workflow-artifact.types';
import { WorkflowRunEntity } from './workflow-run.entity';

/**
 * Entity representing a workflow artifact.
 *
 * @remarks
 * This entity maps to the 'workflow_artifact' table in the database and contains
 * information about artifacts generated during workflow runs. Each artifact
 * is associated with a specific workflow run and has a type, path, and payload
 * that describes the artifact's data.
 *
 * @see {@link WorkflowArtifactPayload} for details on the structure of the payload.
 */
@Entity({ name: 'workflow_artifact' })
@Index(['runId', 'type'])
export class WorkflowArtifactEntity {
  // region Identification

  /**
   * Unique identifier for the workflow artifact.
   */
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  /**
   * FK to the workflow run that generated this artifact.
   */
  @Column({ name: 'run_id', type: 'uuid' })
  runId: string;

  /**
   * Run that generated this artifact.
   */
  @ManyToOne(() => WorkflowRunEntity, (run) => run.artifacts, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'run_id' })
  run: Relation<WorkflowRunEntity>;

  // region Classification

  /**
   * Type of the workflow artifact.
   *
   * @remarks
   * The type of the artifact depends on the kind of operation that was
   * performed during the workflow run that generated it.
   */
  @Column({ enum: WorkflowArtifactTypeEnum, name: 'type', type: 'enum' })
  type: WorkflowArtifactTypeEnum;

  /**
   * Path within the repository that this artifact is associated with.
   *
   * @remarks
   * Defaults to the root path ('.') if not specified. This is used to
   * determine the specific location in the repository relevant to the
   * artifact.
   */
  @Column({ default: '.', name: 'path', type: 'text' })
  path: string;

  // region Data

  /**
   * The payload of the workflow artifact.
   *
   * @remarks
   * This is a JSONB column that stores the actual data of the artifact.
   * The structure of the payload varies depending on the type of artifact.
   *
   * @see {@link WorkflowArtifactPayload} for more details.
   */
  @Column({ name: 'payload', type: 'jsonb' })
  payload: WorkflowArtifactPayload<any>; // @FIXME: This needs more refining.

  // region Meta

  /**
   * Timestamp of artifact creation.
   */
  @CreateDateColumn({
    default: () => 'CURRENT_TIMESTAMP',
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt: Date;
}

import { RepositoryBranchEntity } from '@/repository/entities/repository-branch.entity';
import { RepositoryModule } from '@/repository/repository.module';
import { BullModule } from '@nestjs/bull';
import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GithubModule } from '../github/github.module';
import { RepositoryMetadataEntity } from '../repository/entities/repository-metadata.entity';
import { RepositoryEntity } from '../repository/entities/repository.entity';
import { VulnerabilityModule } from '../vulnerability/vulnerability.module';
import { WorkflowArtifactEntity } from './entities/workflow-artifact.entity';
import { WorkflowRunEntity } from './entities/workflow-run.entity';
import { WorkflowEntity as WorkflowisStatusEntity } from './entities/workflow.entity';
import { WorkflowProcessor } from './processors/workflow.processor';
import { NodeAuditService } from './services/node-audit.service';
import { WorkflowRunnerService } from './services/workflow-runner.service';
import { WorkflowTriggerService } from './services/workflow-trigger.service';
import { WorkflowService } from './services/workflow.service';

/**
 * Workflow module.
 *
 * This module handles all workflow-related operations, including environment
 * management, operation execution, and artifact storage.
 */
@Module({
  controllers: [],
  exports: [WorkflowTriggerService],
  imports: [
    TypeOrmModule.forFeature([
      RepositoryEntity,
      RepositoryMetadataEntity,
      RepositoryBranchEntity,
      WorkflowisStatusEntity,
      WorkflowRunEntity,
      WorkflowArtifactEntity,
    ]),
    BullModule.registerQueue({
      name: 'workflow',
    }),
    forwardRef(() => GithubModule),
    RepositoryModule,
    VulnerabilityModule,
  ],
  providers: [
    WorkflowProcessor,
    WorkflowService,
    WorkflowRunnerService,
    WorkflowTriggerService,
    NodeAuditService,
  ],
})
export class WorkflowModule {}

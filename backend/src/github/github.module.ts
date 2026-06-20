import { RepositoryModule } from '@/repository/repository.module';
import { RepositoryBranchStore } from '@/repository/stores/repository-branch.store';
import { RepositoryStore } from '@/repository/stores/repository.store';
import { WorkflowModule } from '@/workflow/workflow.module';
import { BullModule } from '@nestjs/bull';
import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RepositoryMetadataEntity } from '../repository/entities/repository-metadata.entity';
import { RepositoryEntity } from '../repository/entities/repository.entity';
import { GithubAppsController } from './controllers/github-apps.controller';
import { GithubWebhookController } from './controllers/github-webhook.controller';
import { GithubAccountEntity } from './entities/github-account.entity';
import { GithubAppEntity } from './entities/github-app.entity';
import { GithubWebhookProcessor } from './processors/github-webhook.processor';
import { GithubAppReadService } from './services/github-app-read.service';
import { GitHubAppRegistryService } from './services/github-app-registry.service';
import { GithubAppSeederService } from './services/github-app-seeder.service';
import { GithubAppWriteService } from './services/github-app-write.service';
import { GitHubService } from './services/github.service';
import { GithubAccountStore } from './stores/github-account.store';
import { GithubAppStore } from './stores/github-app.store';

/**
 * GitHub module.
 *
 * @remarks
 * Encapsulates GitHub-related functionality including:
 * - webhook reception + background processing
 * - multi-app startup reconciliation (installations + repositories)
 * - installation mapping persistence (github_account table)
 */
@Module({
  controllers: [GithubWebhookController, GithubAppsController],
  exports: [GitHubService, GitHubAppRegistryService],
  imports: [
    TypeOrmModule.forFeature([
      RepositoryEntity,
      RepositoryMetadataEntity,
      GithubAccountEntity,
      GithubAppEntity,
    ]),
    BullModule.registerQueue({
      name: 'github-webhooks',
    }),
    forwardRef(() => WorkflowModule),
    RepositoryModule,
  ],
  providers: [
    GitHubService,
    GitHubAppRegistryService,
    GithubAppStore,
    GithubAppSeederService,
    GithubAppReadService,
    GithubAppWriteService,
    GithubAccountStore,
    GithubWebhookProcessor,
    RepositoryStore,
    RepositoryBranchStore,
  ],
})
export class GithubModule {}

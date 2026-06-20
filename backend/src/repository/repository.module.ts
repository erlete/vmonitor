import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RepositoryMetadataEntity } from '../repository/entities/repository-metadata.entity';
import { RepositoryEntity } from '../repository/entities/repository.entity';
import { RepositoryController } from './controllers/repository.controller';
import { RepositoryBranchEntity } from './entities/repository-branch.entity';
import { RepositoryArchiveService } from './services/repository-archive.service';
import { RepositoryService } from './services/repository.service';
import { RepositoryStore } from './stores/repository.store';

/**
 * Repository module.
 *
 * This module handles all in-DB repository operations and is typically
 * required by most of the modules related to the core application
 * functionality.
 */
@Module({
  controllers: [RepositoryController],
  exports: [RepositoryService, RepositoryArchiveService, RepositoryStore],
  imports: [
    TypeOrmModule.forFeature([
      RepositoryEntity,
      RepositoryMetadataEntity,
      RepositoryBranchEntity,
    ]),
  ],
  providers: [RepositoryService, RepositoryArchiveService, RepositoryStore],
})
export class RepositoryModule {}

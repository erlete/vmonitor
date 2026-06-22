import { VulnerabilityModule } from '@/vulnerability/vulnerability.module';
import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { StatusController } from './controllers/status.controller';
import { SystemStatusService } from './services/system-status.service';

/**
 * Live system-status surface. Registers the shared `workflow` queue (same name →
 * same underlying queue) for job counts and imports VulnerabilityModule to read
 * the in-memory OSV build hook (OsvSyncService). DataSource is global.
 */
@Module({
  controllers: [StatusController],
  imports: [
    BullModule.registerQueue({ name: 'workflow' }),
    VulnerabilityModule,
  ],
  providers: [SystemStatusService],
})
export class StatusModule {}

import { GithubAccountEntity } from '@/github/entities/github-account.entity';
import { GithubAppEntity } from '@/github/entities/github-app.entity';
import { RepositoryEntity } from '@/repository/entities/repository.entity';
import { OSV_SNAPSHOT_MAX_AGE_MS } from '@/vulnerability/constants/osv.constants';
import { AdvisoryDbSnapshotEntity } from '@/vulnerability/entities/advisory-db-snapshot.entity';
import { FindingEntity } from '@/vulnerability/entities/finding.entity';
import { ReachabilityEnum } from '@/vulnerability/enums/reachability.enum';
import { OsvSyncService } from '@/vulnerability/services/osv-sync.service';
import { MAX_CONCURRENT_WORKFLOW_RUNS } from '@/workflow/constants/limits.constants';
import { WorkflowRunEntity } from '@/workflow/entities/workflow-run.entity';
import { WorkflowStatus } from '@/workflow/enums/workflow-status.enum';
import { InjectQueue } from '@nestjs/bull';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { Queue } from 'bull';
import { DataSource, type EntityTarget, type ObjectLiteral } from 'typeorm';
import {
  OsvIndexStageDto,
  ReachabilityStageDto,
  ScanStageDto,
  StatusSnapshotDto,
  SyncStageDto,
} from '../dto/status.dto';
import { RateSampler } from '../rate-sampler';

// Index rows we surface (matches the dashboard's canonical ecosystem set).
const INDEX_ECOSYSTEMS = [
  'npm',
  'PyPI',
  'Go',
  'crates.io',
  'Maven',
  'RubyGems',
  'NuGet',
];
const SAMPLE_INTERVAL_MS = 2000;

/**
 * Assembles the live status snapshot for the admin status surface. Reads are
 * cheap (BullMQ job counts + indexed COUNTs) plus the in-memory OSV build hook.
 * A background tick feeds the rate sampler, but only while the queue is busy, so
 * an idle system runs no heavy COUNTs.
 */
@Injectable()
export class SystemStatusService implements OnModuleDestroy, OnModuleInit {
  private readonly logger = new Logger(SystemStatusService.name);
  private readonly sampler = new RateSampler();
  private timer: null | ReturnType<typeof setInterval> = null;

  constructor(
    private readonly dataSource: DataSource,
    @InjectQueue('workflow') private readonly workflowQueue: Queue,
    private readonly osvSync: OsvSyncService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.tick().catch((e) =>
        this.logger.debug(
          `status sample tick failed: ${e instanceof Error ? e.message : String(e)}`,
        ),
      );
    }, SAMPLE_INTERVAL_MS);
    if (typeof this.timer.unref === 'function') this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async getSnapshot(): Promise<StatusSnapshotDto> {
    const [counts, osvIndex, scan, reachability, sync] = await Promise.all([
      this.workflowQueue.getJobCounts(),
      this.buildOsvIndex(),
      this.buildScan(),
      this.buildReachability(),
      this.buildSync(),
    ]);
    return {
      osvIndex,
      queue: {
        active: counts.active ?? 0,
        completed: counts.completed ?? 0,
        concurrency: MAX_CONCURRENT_WORKFLOW_RUNS,
        delayed: counts.delayed ?? 0,
        failed: counts.failed ?? 0,
        waiting: counts.waiting ?? 0,
      },
      reachability,
      sampledAt: new Date().toISOString(),
      scan,
      sync,
    };
  }

  /** Background sampling: only run the heavier COUNTs while the queue is busy. */
  private async tick(): Promise<void> {
    const build = this.osvSync.getActiveBuild();
    if (build) this.sampler.record(`osv:${build.ecosystem}`, build.ingested);

    const counts = await this.workflowQueue.getJobCounts();
    const busy = (counts.active ?? 0) > 0 || (counts.waiting ?? 0) > 0;
    if (!busy) return;

    this.sampler.record('reach:analyzed', await this.countReachAnalyzed());
  }

  private async buildOsvIndex(): Promise<OsvIndexStageDto[]> {
    const build = this.osvSync.getActiveBuild();
    const snapRepo = this.dataSource.getRepository(AdvisoryDbSnapshotEntity);

    const rows: OsvIndexStageDto[] = [];
    for (const ecosystem of INDEX_ECOSYSTEMS) {
      if (build && build.ecosystem === ecosystem) {
        const rate = this.sampler.rate(`osv:${ecosystem}`);
        const remaining =
          build.total !== null ? build.total - build.ingested : null;
        rows.push({
          builtAt: null,
          count: build.ingested,
          ecosystem,
          etaSeconds:
            remaining !== null && rate && rate > 0
              ? Math.round(remaining / rate)
              : null,
          phase: build.phase,
          ratePerSec: rate,
          total: build.total,
        });
        continue;
      }
      const snap = await snapRepo
        .createQueryBuilder('s')
        .where(':ecosystem = ANY(s.ecosystems)', { ecosystem })
        .orderBy('s.built_at', 'DESC')
        .getOne();
      const fresh =
        snap !== null &&
        Date.now() - new Date(snap.builtAt).getTime() < OSV_SNAPSHOT_MAX_AGE_MS;
      rows.push({
        builtAt: snap ? new Date(snap.builtAt).toISOString() : null,
        count: null,
        ecosystem,
        etaSeconds: null,
        phase: !snap ? 'missing' : fresh ? 'fresh' : 'stale',
        ratePerSec: null,
        total: null,
      });
    }
    return rows;
  }

  private async buildScan(): Promise<ScanStageDto> {
    const rows = await this.dataSource
      .getRepository(WorkflowRunEntity)
      .createQueryBuilder('wr')
      .select('wr.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('wr.status')
      .getRawMany<{ count: string; status: WorkflowStatus }>();
    const by = (s: WorkflowStatus) =>
      Number(rows.find((r) => r.status === s)?.count ?? 0);
    return {
      failed: by(WorkflowStatus.FAILED),
      queued: by(WorkflowStatus.QUEUED) + by(WorkflowStatus.WAITING),
      running: by(WorkflowStatus.RUNNING),
      succeeded: by(WorkflowStatus.SUCCESS),
    };
  }

  private async buildReachability(): Promise<ReachabilityStageDto> {
    const total = await this.count(FindingEntity);
    const analyzed = await this.countReachAnalyzed();
    return { analyzed, ratePerSec: this.sampler.rate('reach:analyzed'), total };
  }

  private async buildSync(): Promise<SyncStageDto> {
    const [repositories, installations, apps, activeRuns] = await Promise.all([
      this.count(RepositoryEntity),
      this.count(GithubAccountEntity),
      this.count(GithubAppEntity),
      this.dataSource
        .getRepository(WorkflowRunEntity)
        .createQueryBuilder('wr')
        .where('wr.status = :running', { running: WorkflowStatus.RUNNING })
        .getCount(),
    ]);
    return {
      apps,
      auditRunnerActive: activeRuns > 0,
      installations,
      repositories,
    };
  }

  private async countReachAnalyzed(): Promise<number> {
    const row = await this.dataSource
      .getRepository(FindingEntity)
      .createQueryBuilder('f')
      .select('COUNT(*)', 'c')
      .where('f.reachability != :unknown', {
        unknown: ReachabilityEnum.UNKNOWN,
      })
      .getRawOne<{ c: string }>();
    return Number(row?.c ?? 0);
  }

  private async count(entity: EntityTarget<ObjectLiteral>): Promise<number> {
    const row = await this.dataSource
      .getRepository(entity)
      .createQueryBuilder('e')
      .select('COUNT(*)', 'c')
      .getRawOne<{ c: string }>();
    return Number(row?.c ?? 0);
  }
}

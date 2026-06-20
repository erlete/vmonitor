import { ScanScopeKindEnum } from '@/vulnerability/enums/scan-scope-kind.enum';
import {
  OfflineScanService,
  ScopeScanResult,
} from '@/vulnerability/services/offline-scan.service';
import { Injectable, Logger } from '@nestjs/common';
import { DataSource, QueryDeepPartialEntity } from 'typeorm';
import { WorkflowArtifactEntity } from '../entities/workflow-artifact.entity';
import { WorkflowArtifactTypeEnum } from '../enums/workflow-artifact-type.enum';
import { NodeAuditArtifactPayloadV1 } from '../types/workflow-artifact.types';

/**
 * Node Audit Service.
 *
 * @remarks
 * Thin integration seam for the workflow runner. As of Phase 2 the npm-audit
 * registry round-trip is gone: detection is performed offline against the
 * embedded OSV database by {@link OfflineScanService} (npm + pnpm, single
 * packages and workspaces). This service delegates the scan and persists one
 * per-scope {@link WorkflowArtifactEntity} so the artifact contract used by the
 * (Phase 4) read API is preserved.
 *
 * All operations are read-only and do not mutate the snapshot.
 */
@Injectable()
export class NodeAuditService {
  private readonly logger = new Logger(NodeAuditService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly offlineScanService: OfflineScanService,
  ) {}

  /**
   * Runs the offline SCA scan for a repository snapshot and stores artifacts.
   *
   * @param params - Execution parameters
   * @returns Scope-count summary (audited / skipped / errored / total)
   */
  async execute(params: {
    runId: string;
    sha: string;
    snapshotRootPath: string;
    workflowId: string;
  }): Promise<{
    auditedScopes: number;
    erroredScopes: number;
    skippedMissingLockScopes: number;
    totalScopes: number;
  }> {
    const { runId, sha, snapshotRootPath, workflowId } = params;

    const result = await this.offlineScanService.execute({
      runId,
      sha,
      snapshotRootPath,
      workflowId,
    });

    for (const scope of result.scopes) {
      try {
        await this.storeArtifact(runId, scope);
      } catch (error) {
        this.logger.warn(
          `Failed to persist artifact for scope ${scope.scopeKey}: ${
            error instanceof Error ? error.message : 'unknown error'
          }`,
        );
      }
    }

    return result.summary;
  }

  /**
   * Persists a NODE_AUDIT artifact summarizing one scope's offline scan.
   *
   * @remarks
   * Write-once per run via `ON CONFLICT DO NOTHING` on `(runId, type, path)`.
   */
  private async storeArtifact(
    runId: string,
    scope: ScopeScanResult,
  ): Promise<void> {
    const payload: NodeAuditArtifactPayloadV1 = {
      engine: { nodeVersion: process.version, npmVersion: 'offline-osv' },
      execution: {
        command: 'offline-osv-scan',
        cwd: scope.scopeKey,
        durationMs: 0,
        exitCode: 0,
        startedAt: '',
      },
      schema: { name: 'node_audit', version: 1 },
      scope: {
        kind:
          scope.kind === ScanScopeKindEnum.WORKSPACE_ROOT
            ? 'workspace_root'
            : 'standalone',
        missingLock: scope.status === 'skipped_missing_lock',
        packageJsonPath: scope.manifestPath,
        packageLockPath: scope.lockPath ?? undefined,
        path: scope.scopeKey,
      },
      status: scope.status,
      summary:
        scope.status === 'ok'
          ? {
              auditReportVersion: 2,
              totals: {
                critical: scope.totals.critical,
                high: scope.totals.high,
                info: scope.totals.none,
                low: scope.totals.low,
                moderate: scope.totals.medium,
                total: scope.totals.total,
              },
            }
          : undefined,
    };

    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(WorkflowArtifactEntity)
        .createQueryBuilder()
        .insert()
        .into(WorkflowArtifactEntity)
        // jsonb `payload` carries an index-signature shape that defeats
        // QueryDeepPartialEntity inference; cast (see Phase 1 stores).
        .values({
          path: scope.scopeKey,
          payload,
          runId,
          type: WorkflowArtifactTypeEnum.NODE_AUDIT,
        } as unknown as QueryDeepPartialEntity<WorkflowArtifactEntity>)
        .orIgnore()
        .execute();
    });
  }
}

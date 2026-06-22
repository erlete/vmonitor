import { ApiProperty } from '@nestjs/swagger';

/**
 * DTOs for the live system-status surface. Plain classes + @ApiProperty (the
 * codebase convention; validation is not needed - this is a read-only endpoint).
 */

export class QueueStatusDto {
  @ApiProperty({ type: 'number' }) waiting: number;
  @ApiProperty({ type: 'number' }) active: number;
  @ApiProperty({ type: 'number' }) completed: number;
  @ApiProperty({ type: 'number' }) failed: number;
  @ApiProperty({ type: 'number' }) delayed: number;
  @ApiProperty({ description: 'Worker concurrency.', type: 'number' })
  concurrency: number;
}

export class OsvIndexStageDto {
  @ApiProperty({ type: 'string' }) ecosystem: string;
  @ApiProperty({
    description:
      'downloading|ingesting (live build) or fresh|stale|missing (from snapshot).',
    type: 'string',
  })
  phase: 'downloading' | 'fresh' | 'ingesting' | 'missing' | 'stale';
  @ApiProperty({ nullable: true, type: 'number' }) count: null | number;
  @ApiProperty({ nullable: true, type: 'number' }) total: null | number;
  @ApiProperty({ nullable: true, type: 'number' }) ratePerSec: null | number;
  @ApiProperty({ nullable: true, type: 'number' }) etaSeconds: null | number;
  @ApiProperty({ format: 'date-time', nullable: true, type: 'string' })
  builtAt: null | string;
}

export class ScanStageDto {
  @ApiProperty({ type: 'number' }) running: number;
  @ApiProperty({ type: 'number' }) queued: number;
  @ApiProperty({ type: 'number' }) succeeded: number;
  @ApiProperty({ type: 'number' }) failed: number;
}

export class ReachabilityStageDto {
  @ApiProperty({
    description: 'Findings with a verdict (reachability != unknown).',
    type: 'number',
  })
  analyzed: number;
  @ApiProperty({ type: 'number' }) total: number;
  @ApiProperty({
    description: 'Verdicts/sec while a pass is active.',
    nullable: true,
    type: 'number',
  })
  ratePerSec: null | number;
}

export class SyncStageDto {
  @ApiProperty({ type: 'number' }) repositories: number;
  @ApiProperty({ type: 'number' }) installations: number;
  @ApiProperty({ type: 'number' }) apps: number;
  @ApiProperty({
    description: 'True while any workflow run is active.',
    type: 'boolean',
  })
  auditRunnerActive: boolean;
}

export class StatusSnapshotDto {
  @ApiProperty({ format: 'date-time', type: 'string' }) sampledAt: string;
  @ApiProperty({ type: QueueStatusDto }) queue: QueueStatusDto;
  @ApiProperty({ isArray: true, type: OsvIndexStageDto })
  osvIndex: OsvIndexStageDto[];
  @ApiProperty({ type: ScanStageDto }) scan: ScanStageDto;
  @ApiProperty({ type: ReachabilityStageDto })
  reachability: ReachabilityStageDto;
  @ApiProperty({ type: SyncStageDto }) sync: SyncStageDto;
}

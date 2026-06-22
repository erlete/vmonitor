import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StatusSnapshotDto } from '../dto/status.dto';
import { SystemStatusService } from '../services/system-status.service';

/**
 * Live engine-state surface for the admin dashboard. Complements (never
 * duplicates) the Security dashboard: queue health, OSV index build/freshness,
 * scan activity, reachability pass, and GitHub sync. Read-only, no auth guard by
 * design (the backend stays private, frontend-only access).
 */
@ApiTags('status')
@Controller('status')
export class StatusController {
  constructor(private readonly statusService: SystemStatusService) {}

  @Get()
  @ApiOperation({
    description:
      'Live engine state: queue health, OSV index build/freshness, scan ' +
      'activity, reachability pass, and GitHub sync. No result counts.',
    summary: 'System status snapshot',
  })
  @ApiOkResponse({ type: StatusSnapshotDto })
  getStatus(): Promise<StatusSnapshotDto> {
    return this.statusService.getSnapshot();
  }
}

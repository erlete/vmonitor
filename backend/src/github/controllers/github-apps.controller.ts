import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateGithubAppDto,
  GithubAppDto,
  UpdateGithubAppDto,
} from '../dto/github-app.dto';
import { GithubAppReadService } from '../services/github-app-read.service';
import { GithubAppWriteService } from '../services/github-app-write.service';

/**
 * Runtime management of GitHub Apps (credentials in the DB, encrypted at rest).
 * Read endpoints return non-secret metadata only; writes validate against GitHub
 * and hot-reload the registry. No auth guard by design - see the security note
 * in the feature plan; the backend must stay private (frontend-only access).
 */
@ApiTags('github-apps')
@Controller('github-apps')
export class GithubAppsController {
  constructor(
    private readonly readService: GithubAppReadService,
    private readonly writeService: GithubAppWriteService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List GitHub Apps' })
  @ApiOkResponse({ isArray: true, type: GithubAppDto })
  list(): Promise<GithubAppDto[]> {
    return this.readService.list();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a GitHub App' })
  @ApiParam({ format: 'uuid', name: 'id', type: 'string' })
  @ApiOkResponse({ type: GithubAppDto })
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<GithubAppDto> {
    const app = await this.readService.get(id);
    if (!app) throw new NotFoundException(`GitHub app ${id} not found`);
    return app;
  }

  @Post()
  @ApiOperation({ summary: 'Register a GitHub App (validated against GitHub)' })
  @ApiCreatedResponse({ type: GithubAppDto })
  async create(@Body() body: CreateGithubAppDto): Promise<GithubAppDto> {
    const created = await this.writeService.create(body);
    return this.readService.toDto(created);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update / rotate / enable-disable a GitHub App' })
  @ApiParam({ format: 'uuid', name: 'id', type: 'string' })
  @ApiOkResponse({ type: GithubAppDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateGithubAppDto,
  ): Promise<GithubAppDto> {
    const updated = await this.writeService.update(id, body);
    if (!updated) throw new NotFoundException(`GitHub app ${id} not found`);
    return this.readService.toDto(updated);
  }

  @Post(':id/validate')
  @ApiOperation({ summary: 'Re-validate a GitHub App against GitHub' })
  @ApiParam({ format: 'uuid', name: 'id', type: 'string' })
  @ApiOkResponse({ type: GithubAppDto })
  async validate(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<GithubAppDto> {
    const validated = await this.writeService.validate(id);
    if (!validated) throw new NotFoundException(`GitHub app ${id} not found`);
    return this.readService.toDto(validated);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a GitHub App' })
  @ApiParam({ format: 'uuid', name: 'id', type: 'string' })
  @ApiNoContentResponse()
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    const ok = await this.writeService.remove(id);
    if (!ok) throw new NotFoundException(`GitHub app ${id} not found`);
  }
}

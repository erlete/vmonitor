import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { createAppAuth } from '@octokit/auth-app';
import { Octokit } from '@octokit/rest';
import {
  assertValidPrivateKey,
  pemFingerprint,
} from '../common/github-app.helper';
import { CreateGithubAppDto, UpdateGithubAppDto } from '../dto/github-app.dto';
import { GithubAppEntity } from '../entities/github-app.entity';
import { GithubAppStore } from '../stores/github-app.store';
import { GitHubAppRegistryService } from './github-app-registry.service';

/**
 * Write API for GitHub Apps: create / update / rotate / enable-disable / delete.
 * Validates credentials against GitHub before persisting, and hot-reloads the
 * registry after every change so it takes effect without a restart.
 */
@Injectable()
export class GithubAppWriteService {
  private readonly logger = new Logger(GithubAppWriteService.name);

  constructor(
    private readonly store: GithubAppStore,
    private readonly registry: GitHubAppRegistryService,
  ) {}

  async create(dto: CreateGithubAppDto): Promise<GithubAppEntity> {
    assertValidPrivateKey(dto.privateKeyPem);

    if (await this.store.findByKey(dto.key)) {
      throw new ConflictException(`A GitHub app with key "${dto.key}" exists`);
    }
    if (await this.store.findByAppId(dto.appId)) {
      throw new ConflictException(
        `A GitHub app with appId "${dto.appId}" exists`,
      );
    }

    await this.assertGitHubAccepts(dto.appId, dto.privateKeyPem);

    const created = await this.store.create({
      appId: dto.appId,
      fingerprint: pemFingerprint(dto.privateKeyPem),
      key: dto.key,
      lastValidatedAt: new Date(),
      name: dto.name,
      privateKey: dto.privateKeyPem,
      webhookSecret: dto.webhookSecret,
    });

    await this.registry.reloadApp(created.key);
    this.logger.log(
      `Created GitHub app "${created.key}" (ID: ${created.appId})`,
    );
    return created;
  }

  async update(
    id: string,
    dto: UpdateGithubAppDto,
  ): Promise<GithubAppEntity | null> {
    const existing = await this.store.findById(id);
    if (!existing) return null;

    const patch: Parameters<GithubAppStore['update']>[1] = {
      enabled: dto.enabled,
      name: dto.name,
      webhookSecret: dto.webhookSecret,
    };

    if (dto.privateKeyPem !== undefined) {
      assertValidPrivateKey(dto.privateKeyPem);
      await this.assertGitHubAccepts(existing.appId, dto.privateKeyPem);
      patch.privateKey = dto.privateKeyPem;
      patch.fingerprint = pemFingerprint(dto.privateKeyPem);
      patch.lastValidatedAt = new Date();
    }

    const updated = await this.store.update(id, patch);
    // Reload (or evict, if just disabled) so the change is live immediately.
    await this.registry.reloadApp(existing.key);
    this.logger.log(`Updated GitHub app "${existing.key}"`);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const existing = await this.store.findById(id);
    if (!existing) return false;
    await this.store.delete(id);
    this.registry.removeApp(existing.key);
    this.logger.log(`Deleted GitHub app "${existing.key}"`);
    return true;
  }

  /**
   * Re-confirms the stored key/appId still authenticate, stamping
   * `lastValidatedAt`. Returns the refreshed entity or null if not found.
   */
  async validate(id: string): Promise<GithubAppEntity | null> {
    const existing = await this.store.findById(id);
    if (!existing) return null;
    const resolved = this.store.resolve(existing);
    await this.assertGitHubAccepts(resolved.appId, resolved.privateKey);
    return this.store.update(id, { lastValidatedAt: new Date() });
  }

  /**
   * Mints an app JWT from the key and calls GitHub `GET /app`; throws a 400 if
   * the appId/key pair is rejected, so bad credentials never reach the registry.
   */
  private async assertGitHubAccepts(
    appId: string,
    privateKey: string,
  ): Promise<void> {
    try {
      const probe = new Octokit({
        auth: { appId, privateKey },
        authStrategy: createAppAuth,
      } as never);
      await probe.rest.apps.getAuthenticated();
    } catch (error) {
      throw new BadRequestException(
        `GitHub rejected the appId/private key pair: ${
          error instanceof Error ? error.message : 'authentication failed'
        }`,
      );
    }
  }
}

import { Injectable } from '@nestjs/common';
import { GithubAppDto } from '../dto/github-app.dto';
import { GithubAppEntity } from '../entities/github-app.entity';
import { GithubAppStore } from '../stores/github-app.store';

/**
 * Read API for GitHub Apps - returns non-secret metadata only (never the
 * private key or webhook secret).
 */
@Injectable()
export class GithubAppReadService {
  constructor(private readonly store: GithubAppStore) {}

  async list(): Promise<GithubAppDto[]> {
    const apps = await this.store.findAll();
    return apps.map((a) => this.toDto(a));
  }

  async get(id: string): Promise<GithubAppDto | null> {
    const app = await this.store.findById(id);
    return app ? this.toDto(app) : null;
  }

  toDto(e: GithubAppEntity): GithubAppDto {
    return {
      appId: e.appId,
      createdAt: e.createdAt,
      enabled: e.enabled,
      fingerprint: e.fingerprint,
      id: e.id,
      key: e.key,
      lastValidatedAt: e.lastValidatedAt,
      name: e.name,
      updatedAt: e.updatedAt,
    };
  }
}

import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { pemFingerprint } from '../common/github-app.helper';
import { GithubAppStore } from '../stores/github-app.store';

/** One entry in the gitignored seed file. */
interface SeedEntry {
  appId?: unknown;
  key?: unknown;
  name?: unknown;
  privateKey?: unknown;
  privateKeyPath?: unknown;
  webhookSecret?: unknown;
}

/**
 * One-time bootstrap of GitHub Apps from a gitignored JSON file.
 *
 * @remarks
 * If `GITHUB_APPS_SEED_FILE` (default `./github-apps.seed.json`, resolved
 * against the backend cwd) exists, each entry is inserted **only if its `key` is
 * not already in the DB** - so it migrates the old env+PEM setup once without
 * ever clobbering apps later managed through the UI. The file may carry the PEM
 * inline (`privateKey`) or by path (`privateKeyPath`, for the existing `.pem`
 * files). Safe to leave in place (idempotent) or delete after the first boot.
 */
@Injectable()
export class GithubAppSeederService {
  private readonly logger = new Logger(GithubAppSeederService.name);

  constructor(
    private readonly appStore: GithubAppStore,
    private readonly configService: ConfigService,
  ) {}

  async seedIfPresent(): Promise<void> {
    const configured =
      this.configService.get<string>('GITHUB_APPS_SEED_FILE') ??
      './github-apps.seed.json';
    const filePath = path.resolve(configured);

    const raw = await fs.readFile(filePath, 'utf8').catch(() => null);
    if (raw === null) {
      this.logger.debug(
        `No GitHub app seed file at ${filePath}; skipping seed`,
      );
      return;
    }

    let entries: SeedEntry[];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('expected a JSON array');
      entries = parsed as SeedEntry[];
    } catch (error) {
      this.logger.error(
        `Invalid seed file ${filePath}: ${error instanceof Error ? error.message : 'parse error'}`,
      );
      return;
    }

    let seeded = 0;
    let skipped = 0;
    for (const entry of entries) {
      try {
        if (await this.seedEntry(entry)) seeded++;
        else skipped++;
      } catch (error) {
        this.logger.error(
          `Failed to seed app "${String(entry.key)}": ${
            error instanceof Error ? error.message : 'unknown error'
          }`,
        );
      }
    }
    this.logger.log(
      `GitHub app seed complete: ${seeded} seeded, ${skipped} skipped (already present / invalid)`,
    );
  }

  /** Returns true if a new app was created, false if skipped. */
  private async seedEntry(entry: SeedEntry): Promise<boolean> {
    const key = typeof entry.key === 'string' ? entry.key.trim() : '';
    const appId = typeof entry.appId === 'string' ? entry.appId.trim() : '';
    const webhookSecret =
      typeof entry.webhookSecret === 'string' ? entry.webhookSecret : '';

    if (!key || !appId || !webhookSecret) {
      this.logger.warn(
        `Skipping seed entry: requires string key, appId, webhookSecret`,
      );
      return false;
    }

    if (await this.appStore.findByKey(key)) return false; // already present
    if (await this.appStore.findByAppId(appId)) return false;

    const privateKey = await this.resolvePrivateKey(entry);
    if (!privateKey) {
      this.logger.warn(
        `Skipping seed entry "${key}": no readable privateKey/privateKeyPath`,
      );
      return false;
    }

    await this.appStore.create({
      appId,
      fingerprint: pemFingerprint(privateKey),
      key,
      lastValidatedAt: null,
      name: typeof entry.name === 'string' && entry.name ? entry.name : key,
      privateKey,
      webhookSecret,
    });
    this.logger.log(`Seeded GitHub app "${key}" (ID: ${appId})`);
    return true;
  }

  private async resolvePrivateKey(entry: SeedEntry): Promise<null | string> {
    if (
      typeof entry.privateKey === 'string' &&
      entry.privateKey.includes('PRIVATE KEY')
    ) {
      return entry.privateKey;
    }
    if (typeof entry.privateKeyPath === 'string' && entry.privateKeyPath) {
      return fs
        .readFile(path.resolve(entry.privateKeyPath), 'utf8')
        .catch(() => null);
    }
    return null;
  }
}

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { createAppAuth } from '@octokit/auth-app';
import { retry } from '@octokit/plugin-retry';
import { throttling } from '@octokit/plugin-throttling';
import { Octokit } from '@octokit/rest';
import { GithubAppStore, ResolvedGithubApp } from '../stores/github-app.store';
import { GithubAppSeederService } from './github-app-seeder.service';

const ThrottledOctokit = Octokit.plugin(retry, throttling);

/** An app loaded into the registry: its identity, clients, and webhook secret. */
interface AppContext {
  appClient: InstanceType<typeof ThrottledOctokit>;
  appId: string;
  installationClients: Map<string, InstanceType<typeof ThrottledOctokit>>;
  key: string;
  privateKey: string;
  webhookSecret: string;
}

/**
 * GitHub App Registry Service.
 *
 * @remarks
 * Source of truth is the DB ({@link GithubAppStore}); the previous env
 * (`GITHUB_APPS_JSON`) + on-disk PEM loading is gone. At boot it seeds from an
 * optional file, then loads every enabled app into an in-memory map of
 * app-authenticated and installation-authenticated Octokit clients. Mutations
 * via the management API call {@link reloadApp}/{@link removeApp} so changes take
 * effect without a restart. Zero apps is a valid state.
 */
@Injectable()
export class GitHubAppRegistryService implements OnModuleInit {
  private readonly logger = new Logger(GitHubAppRegistryService.name);

  /** App contexts by internal key. */
  private readonly accounts = new Map<string, AppContext>();

  private resolveReady!: () => void;
  readonly ready = new Promise<void>((res) => (this.resolveReady = res));

  constructor(
    private readonly appStore: GithubAppStore,
    private readonly seeder: GithubAppSeederService,
  ) {}

  async onModuleInit() {
    this.logger.log('GitHub App Registry initialization started');

    // Bootstrap from a seed file (insert-if-absent) before loading from DB.
    await this.seeder.seedIfPresent();
    await this.reloadAll();

    this.logger.log(`GitHub App Registry ready (${this.accounts.size} app(s))`);
    this.resolveReady();
  }

  // region Lookups

  /** All registered (enabled, loaded) app keys. */
  getAppKeys(): string[] {
    return Array.from(this.accounts.keys());
  }

  /** GitHub App ID for an internal key. */
  getAppId(appKey: string): string {
    return this.requireApp(appKey).appId;
  }

  /** App-authenticated (JWT) Octokit client. */
  getAppClient(appKey: string): InstanceType<typeof ThrottledOctokit> {
    return this.requireApp(appKey).appClient;
  }

  /**
   * Installation-authenticated Octokit client for an app + installation,
   * cached and lazily created (auto-refreshes tokens via createAppAuth).
   */
  getInstallationClient(
    appKey: string,
    ghAccountId: string,
  ): InstanceType<typeof ThrottledOctokit> {
    const ctx = this.requireApp(appKey);

    const cached = ctx.installationClients.get(ghAccountId);
    if (cached) return cached;

    const installationId = Number(ghAccountId);
    if (!Number.isFinite(installationId)) {
      throw new Error(
        `Invalid ghAccountId "${ghAccountId}" for appKey=${appKey}`,
      );
    }

    const client = new ThrottledOctokit({
      auth: {
        appId: ctx.appId,
        installationId,
        privateKey: ctx.privateKey,
      },
      authStrategy: createAppAuth,
      retry: { doNotRetry: [400, 401, 403, 404, 422] },
      throttle: {
        onRateLimit: (
          _retryAfter: number,
          _options: any,
          _octokit: any,
          retryCount: number,
        ) => retryCount < 2,
        onSecondaryRateLimit: (
          _retryAfter: number,
          _options: any,
          _octokit: any,
          retryCount: number,
        ) => retryCount < 2,
      },
    } as any);

    ctx.installationClients.set(String(installationId), client);
    return client;
  }

  /** Raw installation access token (e.g. for git clone). */
  async getInstallationToken(appKey: string, ghAppInstallationId: string) {
    const ctx = this.requireApp(appKey);
    const installationId = Number(ghAppInstallationId);
    if (!Number.isFinite(installationId)) {
      throw new Error(
        `Invalid ghAccountId "${ghAppInstallationId}" for appKey=${appKey}`,
      );
    }
    const auth = ctx.appClient.auth as any;
    const { token } = await auth({ installationId, type: 'installation' });
    return String(token);
  }

  /** Webhook secret for a GitHub App ID, or `null` if unknown/not loaded. */
  getWebhookSecretByAppId(appId: string): null | string {
    for (const ctx of this.accounts.values()) {
      if (ctx.appId === appId) return ctx.webhookSecret;
    }
    return null;
  }

  /** Every loaded app's webhook secret (for try-each fallback verification). */
  getAllWebhookSecrets(): string[] {
    return Array.from(this.accounts.values(), (c) => c.webhookSecret);
  }

  // region Reload (hot-swap, no restart)

  /** Rebuilds the entire registry from the DB. */
  async reloadAll(): Promise<void> {
    const apps = await this.appStore.listEnabledResolved();
    this.accounts.clear();
    for (const app of apps) this.register(app);
  }

  /**
   * Reloads (or adds) a single app by key from the DB; evicts it if it is now
   * absent or disabled.
   */
  async reloadApp(key: string): Promise<void> {
    const entity = await this.appStore.findByKey(key);
    if (!entity || !entity.enabled) {
      this.removeApp(key);
      return;
    }
    this.register(this.appStore.resolve(entity));
  }

  /** Evicts an app and its cached installation clients/tokens. */
  removeApp(key: string): void {
    this.accounts.delete(key);
  }

  // region Internals

  private register(app: ResolvedGithubApp): void {
    const appClient = new ThrottledOctokit({
      auth: {
        appId: app.appId,
        privateKey: app.privateKey,
      },
      authStrategy: createAppAuth,
      retry: { doNotRetry: [400, 401, 403, 404, 422] },
      throttle: {
        onRateLimit: (
          _retryAfter: number,
          _options: any,
          _octokit: any,
          retryCount: number,
        ) => retryCount < 2,
        onSecondaryRateLimit: (
          _retryAfter: number,
          _options: any,
          _octokit: any,
          retryCount: number,
        ) => retryCount < 2,
      },
    } as any);

    // Fresh context drops any cached installation clients (e.g. on key rotation).
    this.accounts.set(app.key, {
      appClient,
      appId: app.appId,
      installationClients: new Map(),
      key: app.key,
      privateKey: app.privateKey,
      webhookSecret: app.webhookSecret,
    });

    this.logger.log(`Loaded GitHub app ${app.key} (ID: ${app.appId})`);
  }

  private requireApp(appKey: string): AppContext {
    const ctx = this.accounts.get(appKey);
    if (!ctx) throw new Error(`Unknown GitHub appKey: ${appKey}`);
    return ctx;
  }
}

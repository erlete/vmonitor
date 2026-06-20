import { EncryptionService } from '@/common/services/encryption.service';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository as TRepository } from 'typeorm';
import { GithubAppEntity } from '../entities/github-app.entity';

/**
 * A GitHub App with its secrets decrypted, for internal consumers (the registry
 * and webhook verification). Never serialized to the API.
 */
export interface ResolvedGithubApp {
  appId: string;
  enabled: boolean;
  fingerprint: null | string;
  id: string;
  key: string;
  name: string;
  privateKey: string;
  webhookSecret: string;
}

/** Fields for creating an app; secrets are plaintext (encrypted on write). */
export interface CreateGithubAppInput {
  appId: string;
  fingerprint: null | string;
  key: string;
  lastValidatedAt: Date | null;
  name: string;
  privateKey: string;
  webhookSecret: string;
}

/** Mutable fields for an update; secrets, when present, are plaintext. */
export interface UpdateGithubAppInput {
  appId?: string;
  enabled?: boolean;
  fingerprint?: null | string;
  lastValidatedAt?: Date | null;
  name?: string;
  privateKey?: string;
  webhookSecret?: string;
}

/**
 * Persistence for {@link GithubAppEntity}. Owns encryption: secrets are
 * encrypted on write and decrypted only via {@link resolve} for internal use.
 */
@Injectable()
export class GithubAppStore {
  private readonly logger = new Logger(GithubAppStore.name);

  constructor(
    @InjectRepository(GithubAppEntity)
    private readonly repo: TRepository<GithubAppEntity>,
    private readonly encryption: EncryptionService,
  ) {}

  /** All apps (raw, secrets still encrypted) - for the read API to map. */
  findAll(): Promise<GithubAppEntity[]> {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  findById(id: string): Promise<GithubAppEntity | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByKey(key: string): Promise<GithubAppEntity | null> {
    return this.repo.findOne({ where: { key } });
  }

  findByAppId(appId: string): Promise<GithubAppEntity | null> {
    return this.repo.findOne({ where: { appId } });
  }

  /** Enabled apps with secrets decrypted - used to build the registry. */
  async listEnabledResolved(): Promise<ResolvedGithubApp[]> {
    const rows = await this.repo.find({ where: { enabled: true } });
    return rows.map((r) => this.resolve(r));
  }

  /** Decrypts an entity's secrets into a {@link ResolvedGithubApp}. */
  resolve(entity: GithubAppEntity): ResolvedGithubApp {
    return {
      appId: entity.appId,
      enabled: entity.enabled,
      fingerprint: entity.fingerprint,
      id: entity.id,
      key: entity.key,
      name: entity.name,
      privateKey: this.encryption.decrypt(entity.privateKeyEnc),
      webhookSecret: this.encryption.decrypt(entity.webhookSecretEnc),
    };
  }

  async create(input: CreateGithubAppInput): Promise<GithubAppEntity> {
    const entity = this.repo.create({
      appId: input.appId,
      enabled: true,
      fingerprint: input.fingerprint,
      key: input.key,
      lastValidatedAt: input.lastValidatedAt,
      name: input.name,
      privateKeyEnc: this.encryption.encrypt(input.privateKey),
      webhookSecretEnc: this.encryption.encrypt(input.webhookSecret),
    });
    return this.repo.save(entity);
  }

  async update(
    id: string,
    input: UpdateGithubAppInput,
  ): Promise<GithubAppEntity | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    if (input.appId !== undefined) existing.appId = input.appId;
    if (input.name !== undefined) existing.name = input.name;
    if (input.enabled !== undefined) existing.enabled = input.enabled;
    if (input.fingerprint !== undefined)
      existing.fingerprint = input.fingerprint;
    if (input.lastValidatedAt !== undefined) {
      existing.lastValidatedAt = input.lastValidatedAt;
    }
    if (input.privateKey !== undefined) {
      existing.privateKeyEnc = this.encryption.encrypt(input.privateKey);
    }
    if (input.webhookSecret !== undefined) {
      existing.webhookSecretEnc = this.encryption.encrypt(input.webhookSecret);
    }
    return this.repo.save(existing);
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.repo.delete({ id });
    return (res.affected ?? 0) > 0;
  }
}

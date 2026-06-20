import { CUTzEntity } from '@/lib/data/entities/timestamped.entity';
import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A GitHub App's credentials and config, managed at runtime (UI/API) instead of
 * env + on-disk PEM files.
 *
 * @remarks
 * Secrets are stored encrypted (see {@link EncryptionService}); the private key
 * and webhook secret are never returned by the API. `key` is the stable internal
 * identifier and is kept equal to the GitHub App slug so it matches the
 * `gh_app_key` written on {@link GithubAccountEntity} during installation sync
 * and webhook handling.
 */
@Entity({ name: 'github_app' })
export class GithubAppEntity extends CUTzEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  /** Stable internal key (= GitHub App slug). */
  @Index({ unique: true })
  @Column({ length: 64, name: 'key', type: 'varchar' })
  key: string;

  /** GitHub App numeric ID (stored as string). */
  @Index({ unique: true })
  @Column({ length: 32, name: 'app_id', type: 'varchar' })
  appId: string;

  /** Human-friendly display name. */
  @Column({ length: 255, name: 'name', type: 'varchar' })
  name: string;

  /** AES-256-GCM ciphertext of the PEM private key. */
  @Column({ name: 'private_key_enc', type: 'text' })
  privateKeyEnc: string;

  /** AES-256-GCM ciphertext of the webhook secret. */
  @Column({ name: 'webhook_secret_enc', type: 'text' })
  webhookSecretEnc: string;

  /** Short hex SHA-256 of the PEM, for UI identification (not a secret). */
  @Column({ name: 'fingerprint', nullable: true, type: 'varchar', length: 64 })
  fingerprint: null | string;

  /** When false, the app is not loaded into the registry nor used. */
  @Column({ default: true, name: 'enabled', type: 'boolean' })
  enabled: boolean;

  /** Last time the appId/key pair was confirmed valid against GitHub. */
  @Column({ name: 'last_validated_at', nullable: true, type: 'timestamptz' })
  lastValidatedAt: Date | null;
}

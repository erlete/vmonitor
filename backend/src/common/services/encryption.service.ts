import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** AES-GCM parameters. 12-byte IV is the GCM-recommended nonce length. */
const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const KEY_BYTES = 32;
/** Joins iv.tag.ciphertext as base64 segments; the dot is not in base64. */
const SEGMENT_SEP = '.';

/**
 * Symmetric encryption for secrets at rest (GitHub App private keys, webhook
 * secrets).
 *
 * @remarks
 * AES-256-GCM (authenticated) with a fresh random IV per call, so identical
 * plaintexts never produce identical ciphertexts and tampering is detected on
 * decrypt. The master key is derived from the `ENCRYPTION_KEY` env var via
 * SHA-256, so any key length yields a valid 32-byte key; rotating that env value
 * invalidates all stored ciphertexts (re-enter the secrets). Output format is
 * `base64(iv).base64(authTag).base64(ciphertext)` - self-contained, so no
 * schema columns are needed for the IV/tag.
 */
@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly key: Buffer;

  constructor(configService: ConfigService) {
    const secret = configService.get<string>('ENCRYPTION_KEY');
    if (!secret || !secret.trim()) {
      throw new Error(
        'ENCRYPTION_KEY is required to encrypt GitHub App secrets at rest',
      );
    }
    // SHA-256 normalizes any-length input to a 32-byte AES key.
    this.key = createHash('sha256').update(secret, 'utf8').digest();
  }

  /**
   * Encrypts UTF-8 plaintext, returning `base64(iv).base64(tag).base64(ct)`.
   */
  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return [
      iv.toString('base64'),
      tag.toString('base64'),
      ciphertext.toString('base64'),
    ].join(SEGMENT_SEP);
  }

  /**
   * Reverses {@link encrypt}. Throws on a malformed payload or failed auth tag
   * (tampering / wrong key).
   */
  decrypt(payload: string): string {
    const parts = payload.split(SEGMENT_SEP);
    if (parts.length !== 3) {
      throw new Error('Malformed ciphertext (expected iv.tag.ciphertext)');
    }
    const [ivB64, tagB64, ctB64] = parts;
    const decipher = createDecipheriv(
      ALGORITHM,
      this.key,
      Buffer.from(ivB64, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(ctB64, 'base64')),
      decipher.final(),
    ]);
    return plaintext.toString('utf8');
  }
}

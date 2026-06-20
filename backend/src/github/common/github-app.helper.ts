import { createHash, createPrivateKey } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';

/**
 * Short, non-secret SHA-256 fingerprint of a PEM private key, for UI
 * identification (so an operator can tell which key is installed without ever
 * seeing it).
 */
export function pemFingerprint(pem: string): string {
  return createHash('sha256')
    .update(pem.trim(), 'utf8')
    .digest('hex')
    .slice(0, 16);
}

/**
 * Asserts a string parses as a private key (PKCS#1/PKCS#8 PEM). Throws a
 * `BadRequestException` (400) otherwise so malformed input never surfaces as a
 * 500.
 */
export function assertValidPrivateKey(pem: string): void {
  try {
    createPrivateKey(pem);
  } catch (error) {
    throw new BadRequestException(
      `Invalid private key PEM: ${error instanceof Error ? error.message : 'unparseable'}`,
    );
  }
}

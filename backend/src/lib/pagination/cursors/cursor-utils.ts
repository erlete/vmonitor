/**
 * @fileoverview Cursor encoding/decoding with HMAC signing
 *
 * Implements secure, tamper-proof cursor generation using HMAC-SHA256.
 * Cursors are opaque to clients and include query context for validation.
 */

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { InvalidCursorError } from '../errors';
import type { CursorPayload } from '../types/types';

/**
 * Encodes a buffer to base64url format (URL-safe, no padding).
 *
 * @param buf - Buffer to encode
 * @returns Base64url encoded string
 */
function b64urlEncode(buf: Buffer): string {
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

/**
 * Decodes a base64url string to buffer.
 *
 * @param s - Base64url encoded string
 * @returns Decoded buffer
 */
function b64urlDecode(s: string): Buffer {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(b64, 'base64');
}

/**
 * Performs stable JSON stringification with sorted keys.
 *
 * This ensures deterministic hashing for query configuration.
 * Two objects with the same content will always produce the same hash,
 * regardless of key insertion order.
 *
 * @param value - Value to stringify
 * @returns Stable JSON string
 */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  const keys = Object.keys(value).sort();
  const pairs = keys.map((k) => {
    const v = (value as Record<string, unknown>)[k];
    return `${JSON.stringify(k)}:${stableStringify(v)}`;
  });

  return `{${pairs.join(',')}}`;
}

/**
 * Generates a SHA-256 hash of an object (using stable stringification).
 *
 * Used to create a fingerprint of query configuration (filters + sort).
 * If the query changes, the hash changes, invalidating old cursors.
 *
 * @param input - Object to hash (filters, sort, etc.)
 * @returns Hex-encoded SHA-256 hash
 *
 * @example
 * const qh = makeQueryHash({ filters: { ignored: false }, sort: [{ key: 'createdAt', dir: 'desc' }] });
 * // qh = "a1b2c3d4..."
 */
export function makeQueryHash(input: unknown): string {
  const json = stableStringify(input);
  return createHash('sha256').update(json).digest('hex');
}

/**
 * Encodes and signs a cursor payload with HMAC-SHA256.
 *
 * Format: `<payload_base64url>.<signature_base64url>`
 *
 * The signature ensures:
 * - Cursor hasn't been tampered with
 * - Cursor was issued by this server (secret verification)
 * - Query configuration hasn't changed (via query hash)
 *
 * @param payload - Cursor payload to encode
 * @param secret - HMAC secret key (from environment)
 * @returns Opaque cursor string
 *
 * @example
 * const cursor = encodeCursor({
 *   v: 1,
 *   scope: 'repositories:list:v1',
 *   dir: 'next',
 *   sort: [{ key: 'createdAt', dir: 'desc' }, { key: 'id', dir: 'desc' }],
 *   values: { createdAt: '2024-01-09T12:00:00Z', id: '123e4567-...' },
 *   qh: 'a1b2c3d4...',
 *   iat: 1704801600,
 * }, process.env.CURSOR_SECRET!);
 * // cursor = "eyJ2IjoxLCJzY29wZSI6Ii4uLiJ9.a1b2c3d4..."
 */
export function encodeCursor<K extends string>(
  payload: CursorPayload<K>,
  secret: string,
): string {
  // Encode payload as base64url
  const body = b64urlEncode(Buffer.from(JSON.stringify(payload), 'utf8'));

  // Generate HMAC signature
  const sig = createHmac('sha256', secret).update(body).digest();

  // Return format: body.signature
  return `${body}.${b64urlEncode(sig)}`;
}

/**
 * Decodes and verifies a signed cursor.
 *
 * Performs:
 * - Format validation (must be "body.signature")
 * - Signature verification (HMAC with timing-safe comparison)
 * - Payload deserialization
 *
 * @param cursor - Opaque cursor string from client
 * @param secret - HMAC secret key (from environment)
 * @returns Verified cursor payload
 * @throws {InvalidCursorError} If format invalid or signature doesn't match
 *
 * @example
 * try {
 *   const payload = decodeCursor(query.cursor, process.env.CURSOR_SECRET!);
 *   // Use payload.sort, payload.values, etc.
 * } catch (err) {
 *   if (err instanceof InvalidCursorError) {
 *     // Invalid cursor, start from first page
 *   }
 * }
 */
export function decodeCursor<K extends string>(
  cursor: string,
  secret: string,
): CursorPayload<K> {
  // Split into body and signature
  const [bodyB64, sigB64] = cursor.split('.');

  if (!bodyB64 || !sigB64) {
    throw new InvalidCursorError('Formato inválido (esperado: body.signature)');
  }

  // Compute expected signature
  const expected = createHmac('sha256', secret).update(bodyB64).digest();

  // Decode received signature
  let got: Buffer;
  try {
    got = b64urlDecode(sigB64);
  } catch {
    throw new InvalidCursorError('Firma con formato inválido');
  }

  // Verify signature with timing-safe comparison
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) {
    throw new InvalidCursorError('Firma inválida (posible manipulación)');
  }

  // Decode and parse payload
  let payload: CursorPayload<K>;
  try {
    const json = b64urlDecode(bodyB64).toString('utf8');
    payload = JSON.parse(json);
  } catch {
    throw new InvalidCursorError('Payload con formato inválido');
  }

  // Validate payload structure
  if (payload.v !== 1) {
    throw new InvalidCursorError(`Versión no soportada: ${payload.v}`);
  }

  if (!payload.scope || typeof payload.scope !== 'string') {
    throw new InvalidCursorError('Campo scope faltante o inválido');
  }

  if (payload.dir !== 'next' && payload.dir !== 'prev') {
    throw new InvalidCursorError(`Dirección inválida: ${payload.dir}`);
  }

  if (!Array.isArray(payload.sort) || !payload.sort.length) {
    throw new InvalidCursorError('Campo sort faltante o vacío');
  }

  if (!payload.values || typeof payload.values !== 'object') {
    throw new InvalidCursorError('Campo values faltante o inválido');
  }

  if (!payload.qh || typeof payload.qh !== 'string') {
    throw new InvalidCursorError('Campo qh (query hash) faltante');
  }

  if (!payload.iat || typeof payload.iat !== 'number') {
    throw new InvalidCursorError('Campo iat (issued-at) faltante');
  }

  return payload;
}

/**
 * Validates that a cursor matches the expected scope and query configuration.
 *
 * Prevents cursor reuse across different endpoints or when filters/sort change.
 *
 * @param payload - Decoded cursor payload
 * @param expectedScope - Expected scope identifier
 * @param currentQueryHash - Current query configuration hash
 * @throws {InvalidCursorError} If validation fails
 *
 * @example
 * const payload = decodeCursor(query.cursor, secret);
 * validateCursorContext(payload, 'repositories:list:v1', currentQh);
 */
export function validateCursorContext<K extends string>(
  payload: CursorPayload<K>,
  expectedScope: string,
  currentQueryHash: string,
): void {
  if (payload.scope !== expectedScope) {
    throw new InvalidCursorError(
      `Scope mismatch (esperado: ${expectedScope}, recibido: ${payload.scope})`,
    );
  }

  if (payload.qh !== currentQueryHash) {
    throw new InvalidCursorError(
      'Query configuration changed (filters or sort modified). Start from first page.',
    );
  }
}

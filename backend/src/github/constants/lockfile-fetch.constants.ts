/**
 * Lockfile-only fetch constants (Phase 3).
 *
 * @remarks
 * Instead of downloading and extracting the full repository zipball, the runner
 * can fetch just the dependency manifests/lockfiles via the GitHub Git Trees +
 * Blobs API. These bound that fetch and select which files matter. The set
 * mirrors what the npm + pnpm extractors read; other ecosystems extend it.
 */

/**
 * Basenames the offline engine needs to discover and extract a scope.
 */
export const LOCKFILE_FETCH_FILENAMES: ReadonlySet<string> = new Set([
  // npm / pnpm (in-process engine).
  'package.json',
  'package-lock.json',
  'npm-shrinkwrap.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  // Other ecosystems (osv-scanner hybrid path) - must be fetched so the scanner
  // can analyze them; keep in sync with OSV_SCANNER_LOCKFILES.
  'poetry.lock',
  'Pipfile.lock',
  'requirements.txt',
  'pdm.lock',
  'uv.lock',
  'go.mod',
  'Cargo.lock',
  'pom.xml',
  'gradle.lockfile',
  'buildscript-gradle.lockfile',
  'Gemfile.lock',
  'packages.lock.json',
]);

/**
 * Maximum number of matching files fetched per repository (guards pathological
 * monorepos); beyond this the runner falls back to the full archive.
 *
 * @default 500
 */
export const LOCKFILE_FETCH_MAX_FILES = 500;

/**
 * Maximum size of a single fetched blob.
 *
 * @default 16 MiB
 */
export const LOCKFILE_FETCH_MAX_BLOB_BYTES = 16 * 1024 * 1024;

/**
 * Maximum aggregate size of all fetched blobs.
 *
 * @default 64 MiB
 */
export const LOCKFILE_FETCH_MAX_TOTAL_BYTES = 64 * 1024 * 1024;

/**
 * Whether the runner attempts the lockfile-only fetch before the full archive.
 *
 * @remarks
 * Reads `LOCKFILE_ONLY_FETCH`; defaults to enabled. On any failure (truncated
 * tree, API error, limit exceeded) the runner transparently falls back to the
 * full zipball download, so this only governs the fast path.
 */
export function lockfileOnlyFetchEnabled(): boolean {
  const raw = process.env.LOCKFILE_ONLY_FETCH;
  if (raw === undefined) return true;
  return raw !== 'false' && raw !== '0';
}

import type { WorkflowArtifactTypeEnum } from '../enums/workflow-artifact-type.enum';

/**
 * Payload structure for different workflow artifact types.
 *
 * Each artifact type has its own specific payload schema.
 *
 * @param {T} T - The type of workflow artifact.
 * @returns The payload structure corresponding to the artifact type.
 */
export type WorkflowArtifactPayload<T extends WorkflowArtifactTypeEnum> = {
  [WorkflowArtifactTypeEnum.NODE_AUDIT]: NodeAuditArtifactPayloadV1;
  [WorkflowArtifactTypeEnum.NODE_DEPS_SCAN]: NodeDepsScanArtifactPayload;
}[T];

/**
 * Versioned payload schema for NODE_AUDIT artifacts.
 *
 * @remarks
 * This payload captures the complete state of an npm audit operation for a single
 * auditable scope (workspace root or standalone package). It includes:
 * - Execution metadata (engine versions, command, timing)
 * - Scope identification (path, kind, lock status)
 * - Normalized vulnerability list (advisory-level, no raw JSON)
 * - Error details if execution failed
 *
 * The payload is designed for:
 * - Cross-repo vulnerability indexing via stable vulnerabilityKey
 * - Artifact storage in WorkflowArtifactEntity
 * - Feeding VulnerabilityTrackingService for detection reconciliation
 *
 * @see {@link https://docs.npmjs.com/cli/v11/commands/npm-audit} npm audit JSON output format
 */
export type NodeAuditArtifactPayloadV1 = {
  /**
   * Node.js and npm versions used for audit execution.
   *
   * @remarks
   * Captured once per execute() call and applied to all scopes.
   * Useful for correlating audit results with engine versions.
   */
  engine: {
    /**
     * Node.js version (e.g., "v24.0.0").
     */
    nodeVersion: string;

    /**
     * npm version (e.g., "10.2.3").
     */
    npmVersion: string;
  };

  /**
   * Error details (only present if status is 'error').
   *
   * @remarks
   * Captures structured error information for debugging failed audits.
   */
  error?: {
    /**
     * Error kind classification.
     */
    kind: 'audit_failed' | 'invalid_json' | 'spawn_failed' | 'timeout';

    /**
     * Error message.
     */
    message: string;

    /**
     * Snippet of stderr output (capped to NODE_AUDIT_STDERR_SNIPPET_MAX).
     */
    stderrSnippet?: string;
  };

  /**
   * Execution metadata (only present if audit was attempted).
   *
   * @remarks
   * Captures command, timing, and exit code for audit execution.
   * Absent if status is 'skipped_missing_lock'.
   */
  execution?: {
    /**
     * Command executed (always "npm audit --json").
     */
    command: string;

    /**
     * Absolute path where command was executed.
     */
    cwd: string;

    /**
     * Execution duration in milliseconds.
     */
    durationMs: number;

    /**
     * Process exit code (null if timeout/spawn failure).
     *
     * @remarks
     * npm audit returns non-zero exit codes when vulnerabilities are found,
     * so non-zero does not always indicate failure.
     */
    exitCode: null | number;

    /**
     * ISO 8601 timestamp when execution started.
     */
    startedAt: string;
  };

  /**
   * Schema identifier for versioning.
   *
   * @remarks
   * Allows future schema evolution while maintaining backward compatibility.
   * Consumers can check version and handle accordingly.
   */
  schema: {
    name: 'node_audit';
    version: 1;
  };

  /**
   * Scope identification and context.
   *
   * @remarks
   * Identifies the auditable scope (workspace root or standalone package)
   * and provides paths for correlation with repository structure.
   */
  scope: {
    /**
     * Kind of auditable scope.
     */
    kind: 'standalone' | 'workspace_root';

    /**
     * Whether package-lock.json is missing.
     *
     * @remarks
     * If true, audit was skipped and status is 'skipped_missing_lock'.
     */
    missingLock: boolean;

    /**
     * Relative POSIX path to package.json.
     */
    packageJsonPath: string;

    /**
     * Relative POSIX path to package-lock.json (if exists).
     */
    packageLockPath?: string;

    /**
     * Scope key (relative POSIX path from snapshot root).
     *
     * @remarks
     * Used as WorkflowArtifactEntity.scopeKey.
     * - Workspace root: relative path to workspace root directory
     * - Standalone package: relative path to package directory
     * - Root-level package: "." or "__root__"
     */
    path: string;
  };

  /**
   * Execution status for this scope.
   *
   * @remarks
   * - `ok`: Audit executed successfully and parsed
   * - `skipped_missing_lock`: No package-lock.json present, audit skipped
   * - `error`: Execution or parsing failed (see error field)
   */
  status: 'error' | 'ok' | 'skipped_missing_lock';

  /**
   * Audit summary totals (only present if audit succeeded and parsed).
   *
   * @remarks
   * Aggregated counts from npm audit report v2 metadata section.
   */
  summary?: {
    /**
     * Audit report version (always 2 for npm audit v2 format).
     */
    auditReportVersion: 2;

    /**
     * Dependency counts by type (optional, may not be present in all reports).
     */
    dependencies?: Partial<{
      dev: number;
      optional: number;
      peer: number;
      peerOptional: number;
      prod: number;
      total: number;
    }>;

    /**
     * Vulnerability totals by severity.
     */
    totals: {
      critical: number;
      high: number;
      info: number;
      low: number;
      moderate: number;
      total: number;
    };
  };

  /**
   * Normalized vulnerability records (advisory-level).
   *
   * @remarks
   * Each element represents a unique advisory from npm audit report.
   * Raw audit JSON is NOT stored here; only normalized, stable fields.
   *
   * These records are used to:
   * - Build VulnerabilityEntity via VulnerabilityTrackingService
   * - Provide stable vulnerabilityKey for cross-repo indexing
   * - Populate VulnerabilityDetectionEntity.context with occurrence details
   *
   * Array is absent if status is not 'ok' or no vulnerabilities found.
   */
  vulnerabilities?: Array<{
    /**
     * Fix availability and details.
     */
    fix?: {
      available: boolean;
      isSemVerMajor?: boolean;
      name?: string;
      version?: string;
    };

    /**
     * Extracted identifiers (GHSA, CVE) from advisory URL.
     */
    identifiers?: {
      cve?: string;
      ghsa?: string;
    };

    /**
     * Whether this is a direct dependency.
     */
    isDirect?: boolean;

    /**
     * Number of occurrence nodes in dependency tree.
     *
     * @remarks
     * Original nodes array is truncated to NODE_AUDIT_MAX_VULN_NODES_PER_VULN
     * to prevent payload bloat. This count reflects the original count before truncation.
     */
    nodesCount: number;

    /**
     * Top-level vulnerable package name from report.vulnerabilities.
     *
     * @remarks
     * This is the key from npm audit's vulnerabilities object, representing
     * the package that has the vulnerability (not necessarily the root cause).
     */
    packageName: string;

    /**
     * Severity level (serialized as string): info | low | moderate | high |
     * critical.
     *
     * @see {@link https://docs.npmjs.com/cli/v11/commands/npm-audit}
     */
    severity: string;

    /**
     * npm audit source ID (numeric, stable).
     *
     * @remarks
     * Present in npm audit v2 reports. Preferred for vulnerabilityKey derivation.
     */
    source?: number;

    /**
     * Advisory title (human-readable summary).
     */
    title?: string;

    /**
     * Advisory URL (GitHub Advisory, npm, etc.).
     */
    url?: string;

    /**
     * Stable, deterministic key for cross-repo vulnerability indexing.
     *
     * @remarks
     * Derived using deriveVulnerabilityKey() logic:
     * - `npm:source:${source}` if npm audit provides source ID
     * - `ghsa:${GHSA_ID}` if GHSA identifier extracted from URL
     * - `cve:${CVE_ID}` if CVE identifier extracted from URL
     * - `hash:${sha256}` if no stable ID available (fallback)
     *
     * Must be unique per advisory but stable across runs.
     */
    vulnerabilityKey: string;

    /**
     * Vulnerable version range (e.g., ">=1.0.0 <2.0.0").
     */
    vulnerableRange?: string;
  }>;
};

/**
 * Payload structure for Node Dependencies Scan artifacts.
 *
 * Includes a list of dependencies and their details.
 */
export type NodeDepsScanArtifactPayload = {
  dependencies: Array<{
    dependencies: Record<string, string>;
    dev: boolean;
    name: string;
    optional: boolean;
    peer: boolean;
    version: string;
  }>;
  packageName: string;
  totalDependencies: number;
  version: string;
};

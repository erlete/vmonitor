export interface paths {
    "/github-apps": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List GitHub Apps */
        get: operations["GithubAppsController_list"];
        put?: never;
        /** Register a GitHub App (validated against GitHub) */
        post: operations["GithubAppsController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/github-apps/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get a GitHub App */
        get: operations["GithubAppsController_get"];
        put?: never;
        post?: never;
        /** Delete a GitHub App */
        delete: operations["GithubAppsController_remove"];
        options?: never;
        head?: never;
        /** Update / rotate / enable-disable a GitHub App */
        patch: operations["GithubAppsController_update"];
        trace?: never;
    };
    "/github-apps/{id}/validate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Re-validate a GitHub App against GitHub */
        post: operations["GithubAppsController_validate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/repositories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List repositories
         * @description Retrieve a cursor-paginated list of repositories with flexible sorting and filtering. Supports filtering by repository properties, date ranges, and soft-delete status. Returns HMAC-signed cursors for secure forward/backward navigation.
         */
        get: operations["RepositoryController_listRepositories"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/repositories/branches": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List repository branches
         * @description Retrieve a cursor-paginated list of repository branches with flexible sorting and filtering. Typically filtered by repositoryId to get branches for a specific repository. Supports filtering by branch name, default status, and soft-delete status.
         */
        get: operations["RepositoryController_listBranches"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/repositories/metadata": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List repository metadata
         * @description Retrieve a cursor-paginated list of repository metadata records. Each record contains the raw GitHub API payload for a repository. Typically queried by repositoryId to get metadata for specific repositories.
         */
        get: operations["RepositoryController_listMetadata"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * System status snapshot
         * @description Live engine state: queue health, OSV index build/freshness, scan activity, reachability pass, and GitHub sync. No result counts.
         */
        get: operations["StatusController_getStatus"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/vulnerabilities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List vulnerabilities
         * @description Cursor-paginated list of canonical vulnerabilities (union-find clusters of source advisories). Filter by severity, status, scheme, CVSS base score, and EPSS.
         */
        get: operations["VulnerabilitiesController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/vulnerabilities/{id}/findings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List findings for a vulnerability
         * @description Blast radius: every open finding for this vulnerability cluster across all repositories and environments.
         */
        get: operations["VulnerabilitiesController_findings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/vulnerabilities/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a vulnerability
         * @description A single canonical vulnerability with its source advisories and affected packages.
         */
        get: operations["VulnerabilitiesController_detail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/packages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List packages
         * @description Cursor-paginated list of canonical packages (PURL bases). Filter by ecosystem, name, or purlBase.
         */
        get: operations["PackagesController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/packages/{id}/findings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List findings for a package
         * @description Every open finding introduced by this package across all repositories and environments.
         */
        get: operations["PackagesController_findings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/packages/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a package
         * @description A single package with its known resolved versions.
         */
        get: operations["PackagesController_detail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/findings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List current findings
         * @description Cursor-paginated list of open findings. Filter by workflow, scope, ecosystem, severity, relationship (direct/transitive), dependency scope (runtime/dev), fixability, package, and cluster.
         */
        get: operations["FindingsController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/findings/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a finding
         * @description A single finding (any state) with its cluster + package summaries and dependency-path occurrences.
         */
        get: operations["FindingsController_detail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/environments/scopes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List scopes
         * @description Cursor-paginated list of scan scopes. Typically filtered by workflowId to list one environment’s scopes.
         */
        get: operations["EnvironmentsController_listScopes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/environments/scopes/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a scope
         * @description A scope with open-finding severity tallies and last-scan provenance (lockfile hash + snapshot).
         */
        get: operations["EnvironmentsController_getScope"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/environments/scopes/{id}/findings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List findings in a scope
         * @description Open findings in a scope.
         */
        get: operations["EnvironmentsController_scopeFindings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/environments/scopes/{id}/timeline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a scope timeline
         * @description Append-only evaluation timeline for a scope (finding events).
         */
        get: operations["EnvironmentsController_scopeTimeline"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/dashboard/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Dashboard summary
         * @description Open-finding rollup: totals, fixable count, distinct affected workflows/scopes/clusters/packages, and counts by severity and ecosystem.
         */
        get: operations["DashboardController_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/dashboard/sla": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * SLA / age summary
         * @description SLA breach buckets per severity (Critical 7d, High 30d, Medium 60d, Low 90d) over open findings.
         */
        get: operations["DashboardController_sla"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/analytics/timeseries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Findings activity timeseries
         * @description Detected vs resolved findings over time, bucketed by day or week. Defaults to the last 30 days. Optionally filtered by workflow and ecosystem.
         */
        get: operations["AnalyticsController_timeseries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/suppressions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List suppressions
         * @description Cursor-paginated list of suppressions. Filter by scope type, reason, and expiry (active vs expired).
         */
        get: operations["SuppressionsController_list"];
        put?: never;
        /**
         * Create a suppression
         * @description Create a suppression / triage decision. Use scopeType=global_vex + reason=not_affected + vexJustification to author a VEX statement. Active suppressions are excluded from the findings list and dashboard.
         */
        post: operations["SuppressionsController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/suppressions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Revoke a suppression
         * @description Revoke (delete) a suppression by id.
         */
        delete: operations["SuppressionsController_revoke"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        GithubAppDto: {
            /** Format: uuid */
            id: string;
            /** @description Internal key (= GitHub App slug). */
            key: string;
            appId: string;
            name: string;
            enabled: boolean;
            /** @description Short SHA-256 of the private key (not a secret). */
            fingerprint?: string | null;
            /** Format: date-time */
            lastValidatedAt?: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        CreateGithubAppDto: {
            /** @description Internal key (= GitHub App slug). */
            key: string;
            appId: string;
            name: string;
            /** @description PEM private key (PKCS#1/PKCS#8). */
            privateKeyPem: string;
            /** @description GitHub App webhook secret. */
            webhookSecret: string;
        };
        UpdateGithubAppDto: {
            name?: string;
            enabled?: boolean;
            /** @description New PEM private key to rotate to. */
            privateKeyPem?: string;
            /** @description New webhook secret to rotate to. */
            webhookSecret?: string;
        };
        RepositoryDto: {
            /**
             * Format: uuid
             * @description Internal UUID identifier
             * @example 550e8400-e29b-41d4-a716-446655440000
             */
            id: string;
            /**
             * @description GitHub repository numeric ID (stored as string for int64 safety)
             * @example 12345678
             */
            ghId: string;
            /**
             * @description Repository name on GitHub
             * @example my-awesome-project
             */
            ghName: string;
            /**
             * @description Full repository name including owner
             * @example organization/my-awesome-project
             */
            ghFullName: string;
            /**
             * @description Whether the repository is excluded from operations
             * @example false
             */
            ignored: boolean;
            /**
             * @description Reason why the repository is ignored
             * @example archived
             * @enum {string|null}
             */
            ignoreReason?: "archived" | "fork" | "private" | "manual" | "other" | null;
            /**
             * Format: uuid
             * @description UUID of the owning GitHub account
             * @example 660e8400-e29b-41d4-a716-446655440000
             */
            accountId: string;
            /**
             * Format: date-time
             * @description When the repository was created on GitHub
             * @example 2023-01-15T10:30:00Z
             */
            ghCreatedAt?: string | null;
            /**
             * Format: date-time
             * @description When the repository was last updated on GitHub
             * @example 2024-03-20T14:45:30Z
             */
            ghUpdatedAt?: string | null;
            /**
             * Format: date-time
             * @description When the last push occurred on GitHub
             * @example 2024-03-22T09:15:00Z
             */
            ghPushedAt?: string | null;
            /**
             * Format: date-time
             * @description When the repository was soft-deleted
             * @example null
             */
            deletedAt?: string | null;
        };
        RepositoryBranchDto: {
            /**
             * Format: uuid
             * @description Internal UUID identifier
             * @example 550e8400-e29b-41d4-a716-446655440000
             */
            id: string;
            /**
             * Format: uuid
             * @description UUID of the owning repository
             * @example 660e8400-e29b-41d4-a716-446655440000
             */
            repositoryId: string;
            /**
             * @description Branch short name (e.g., main, feature/x)
             * @example main
             */
            name: string;
            /**
             * @description Branch full ref (e.g., refs/heads/main)
             * @example refs/heads/main
             */
            fullRef: string;
            /**
             * @description Current HEAD commit SHA
             * @example a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0
             */
            headSha?: string | null;
            /**
             * @description Whether this is the repository's default branch
             * @example true
             */
            isDefault: boolean;
            /**
             * Format: date-time
             * @description Last observation timestamp (webhook or reconciliation)
             * @example 2024-03-22T09:15:00Z
             */
            lastSeenAt: string;
            /**
             * Format: date-time
             * @description When the branch record was created
             * @example 2024-01-15T10:30:00Z
             */
            createdAt: string;
            /**
             * Format: date-time
             * @description When the branch record was last updated
             * @example 2024-03-20T14:45:30Z
             */
            updatedAt: string;
            /**
             * Format: date-time
             * @description When the branch was soft-deleted (null if active)
             * @example null
             */
            deletedAt?: string | null;
        };
        RepositoryMetadataDto: {
            /**
             * Format: uuid
             * @description UUID of the repository (serves as both PK and FK)
             * @example 550e8400-e29b-41d4-a716-446655440000
             */
            repositoryId: string;
            /**
             * @description Raw GitHub repository metadata as received from GitHub API
             * @example {
             *       "default_branch": "main",
             *       "has_issues": true,
             *       "has_wiki": false,
             *       "language": "TypeScript",
             *       "size": 1024
             *     }
             */
            payload: {
                [key: string]: unknown;
            };
        };
        QueueStatusDto: {
            waiting: number;
            active: number;
            completed: number;
            failed: number;
            delayed: number;
            /** @description Worker concurrency. */
            concurrency: number;
        };
        OsvIndexStageDto: {
            ecosystem: string;
            /** @description downloading|ingesting (live build) or fresh|stale|missing (from snapshot). */
            phase: string;
            count: number | null;
            total: number | null;
            ratePerSec: number | null;
            etaSeconds: number | null;
            /** Format: date-time */
            builtAt: string | null;
        };
        ScanStageDto: {
            running: number;
            queued: number;
            succeeded: number;
            failed: number;
        };
        ReachabilityStageDto: {
            /** @description Findings with a verdict (reachability != unknown). */
            analyzed: number;
            total: number;
            /** @description Verdicts/sec while a pass is active. */
            ratePerSec: number | null;
        };
        SyncStageDto: {
            repositories: number;
            installations: number;
            apps: number;
            /** @description True while any workflow run is active. */
            auditRunnerActive: boolean;
        };
        StatusSnapshotDto: {
            /** Format: date-time */
            sampledAt: string;
            queue: components["schemas"]["QueueStatusDto"];
            osvIndex: components["schemas"]["OsvIndexStageDto"][];
            scan: components["schemas"]["ScanStageDto"];
            reachability: components["schemas"]["ReachabilityStageDto"];
            sync: components["schemas"]["SyncStageDto"];
        };
        VulnerabilityClusterDto: {
            /** Format: uuid */
            id: string;
            /** @description Deterministic canonical identifier (e.g. CVE-2024-1234). */
            canonicalId: string;
            /** @enum {string} */
            canonicalScheme: "cve" | "ghsa" | "go" | "hash" | "osv" | "pysec" | "rustsec";
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            /** @enum {string} */
            status: "active" | "resolved";
            maxBaseScore?: number | null;
            epss?: number | null;
            epssPercentile?: number | null;
            /** @description Every member identifier in the cluster (ids + aliases). */
            aliasSet: string[];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** @description Filter only: whether the cluster has ≥1 open finding in a monitored environment. Most imported advisories affect nothing. */
            affected?: boolean;
        };
        CurrentFindingDto: {
            /** Format: uuid */
            findingId: string;
            /** Format: uuid */
            workflowId: string;
            /** Format: uuid */
            scopeId: string;
            /** Format: uuid */
            packageId: string;
            /** Format: uuid */
            clusterId: string;
            ecosystem: string;
            detectedVersion?: string | null;
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            /** @enum {string} */
            relationship: "direct" | "transitive";
            /** @enum {string} */
            depScope: "development" | "optional" | "peer" | "runtime";
            fixedVersion?: string | null;
            isFixable: boolean;
            /** @enum {string} */
            reachability: "function_reachable" | "package_reachable" | "unknown" | "unreachable";
            /** Format: date-time */
            firstSeenAt: string;
            /** Format: date-time */
            lastSeenAt: string;
            packageName: string;
            packageNamespace?: string | null;
            purlBase: string;
            canonicalId: string;
            /** @enum {string} */
            canonicalScheme: "cve" | "ghsa" | "go" | "hash" | "osv" | "pysec" | "rustsec";
            maxBaseScore?: number | null;
            epss?: number | null;
            scopeRepositoryName?: string | null;
            scopeRef?: string | null;
            scopeKey?: string | null;
        };
        AdvisorySummaryDto: {
            /** Format: uuid */
            id: string;
            /** @description Feed-native id (GHSA-…, CVE-…). */
            sourceId: string;
            /** @description Originating feed (ghsa, nvd, …). */
            source: string;
            summary?: string | null;
            aliases: string[];
            cwes: string[];
            /** Format: date-time */
            published?: string | null;
            /** Format: date-time */
            modified?: string | null;
            /** Format: date-time */
            withdrawn?: string | null;
        };
        AffectedPackageDto: {
            ecosystem: string;
            /** @description Affected package name as published. */
            packageName: string;
            /** @description Known fixed versions surfaced for remediation. */
            fixedVersions: string[];
        };
        VulnerabilityClusterDetailDto: {
            /** Format: uuid */
            id: string;
            /** @description Deterministic canonical identifier (e.g. CVE-2024-1234). */
            canonicalId: string;
            /** @enum {string} */
            canonicalScheme: "cve" | "ghsa" | "go" | "hash" | "osv" | "pysec" | "rustsec";
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            /** @enum {string} */
            status: "active" | "resolved";
            maxBaseScore?: number | null;
            epss?: number | null;
            epssPercentile?: number | null;
            /** @description Every member identifier in the cluster (ids + aliases). */
            aliasSet: string[];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** @description Filter only: whether the cluster has ≥1 open finding in a monitored environment. Most imported advisories affect nothing. */
            affected?: boolean;
            advisories: components["schemas"]["AdvisorySummaryDto"][];
            affectedPackages: components["schemas"]["AffectedPackageDto"][];
        };
        PackageDto: {
            /** Format: uuid */
            id: string;
            /** @description Versionless PURL (pkg:type/ns/name). */
            purlBase: string;
            ecosystem: string;
            /** @description PURL type (npm, pypi, …). */
            type: string;
            namespace?: string | null;
            name: string;
            /** Format: date-time */
            createdAt: string;
        };
        PackageVersionDto: {
            /** Format: uuid */
            id: string;
            version: string;
            /** @description Full PURL including version. */
            purl: string;
        };
        PackageDetailDto: {
            /** Format: uuid */
            id: string;
            /** @description Versionless PURL (pkg:type/ns/name). */
            purlBase: string;
            ecosystem: string;
            /** @description PURL type (npm, pypi, …). */
            type: string;
            namespace?: string | null;
            name: string;
            /** Format: date-time */
            createdAt: string;
            versions: components["schemas"]["PackageVersionDto"][];
        };
        FindingClusterDto: {
            /** Format: uuid */
            id: string;
            canonicalId: string;
            /** @enum {string} */
            canonicalScheme: "cve" | "ghsa" | "go" | "hash" | "osv" | "pysec" | "rustsec";
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            /** @enum {string} */
            status: "active" | "resolved";
            maxBaseScore?: number | null;
            epss?: number | null;
        };
        FindingPackageDto: {
            /** Format: uuid */
            id: string;
            purlBase: string;
            ecosystem: string;
            namespace?: string | null;
            name: string;
        };
        OccurrenceDto: {
            /** @description Dependency path root → leaf. */
            depPath: string[];
            manifestPath?: string | null;
            isDirect: boolean;
        };
        FindingDetailDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            scopeId: string;
            /** Format: uuid */
            clusterId: string;
            /** Format: uuid */
            packageId: string;
            ecosystem: string;
            detectedVersion?: string | null;
            /** @enum {string} */
            state: "auto_dismissed" | "dismissed" | "fixed" | "open";
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            /** @enum {string} */
            relationship: "direct" | "transitive";
            /** @enum {string} */
            depScope: "development" | "optional" | "peer" | "runtime";
            fixedVersion?: string | null;
            isFixable: boolean;
            /** @enum {string} */
            reachability: "function_reachable" | "package_reachable" | "unknown" | "unreachable";
            /** Format: date-time */
            firstSeenAt: string;
            /** Format: date-time */
            lastSeenAt: string;
            /** Format: date-time */
            lastEvaluatedAt: string;
            /** Format: date-time */
            resolvedAt?: string | null;
            cluster: components["schemas"]["FindingClusterDto"];
            package: components["schemas"]["FindingPackageDto"];
            occurrences: components["schemas"]["OccurrenceDto"][];
        };
        ScopeSeverityTotalsDto: {
            critical: number;
            high: number;
            medium: number;
            low: number;
            none: number;
            total: number;
        };
        ScanScopeListItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            workflowId: string;
            ecosystem: string;
            /** @description Relative POSIX directory of the scope. */
            scopeKey: string;
            manifestPath: string;
            lockPath?: string | null;
            /** @enum {string} */
            kind: "module" | "standalone" | "workspace_member" | "workspace_root";
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: uuid */
            repositoryId: string;
            /** @description Repository short name (ghName). */
            repositoryName: string;
            /** @description Branch / ref short name. */
            ref: string;
            totals: components["schemas"]["ScopeSeverityTotalsDto"];
        };
        ScanScopeSummaryDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            workflowId: string;
            ecosystem: string;
            /** @description Relative POSIX directory of the scope. */
            scopeKey: string;
            manifestPath: string;
            lockPath?: string | null;
            /** @enum {string} */
            kind: "module" | "standalone" | "workspace_member" | "workspace_root";
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            totals: components["schemas"]["ScopeSeverityTotalsDto"];
            /** @description Lockfile content hash of the last reconciliation. */
            lastLockfileHash?: string | null;
            /**
             * Format: uuid
             * @description Advisory DB snapshot id of the last reconciliation.
             */
            lastSnapshotId?: string | null;
        };
        FindingEventDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            findingId: string;
            /** Format: uuid */
            runId: string;
            /** Format: uuid */
            clusterId: string;
            ecosystem: string;
            /** @description Scanned commit SHA. */
            sha: string;
            /** @description Whether the finding was detected in this run. */
            detected: boolean;
            /** @enum {string} */
            stateAfter: "auto_dismissed" | "dismissed" | "fixed" | "open";
            /** Format: date-time */
            createdAt: string;
            /** @description Affected package name (enriched for human-readable timelines). */
            packageName?: string | null;
            /** @description Canonical advisory id (CVE/GHSA) the event refers to. */
            canonicalId?: string | null;
        };
        SeverityCountDto: {
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            count: number;
        };
        NamedCountDto: {
            name: string;
            count: number;
        };
        DashboardSummaryDto: {
            totalOpen: number;
            /** @description Open findings with a known fix. */
            fixableOpen: number;
            /** @description Distinct workflows with open findings. */
            affectedWorkflows: number;
            /** @description Distinct scopes with open findings. */
            affectedScopes: number;
            /** @description Distinct vulnerability clusters open. */
            affectedClusters: number;
            /** @description Distinct packages with open findings. */
            affectedPackages: number;
            bySeverity: components["schemas"]["SeverityCountDto"][];
            byEcosystem: components["schemas"]["NamedCountDto"][];
            /** @description Open findings grouped by reachability facet. */
            byReachability: components["schemas"]["NamedCountDto"][];
        };
        SlaSeverityBucketDto: {
            /** @enum {string} */
            severity: "critical" | "high" | "low" | "medium" | "none";
            /** @description SLA window in days for this severity. */
            slaDays: number;
            total: number;
            /** @description Open longer than the SLA window. */
            breached: number;
            withinSla: number;
        };
        SlaSummaryDto: {
            totalOpen: number;
            totalBreached: number;
            bySeverity: components["schemas"]["SlaSeverityBucketDto"][];
        };
        TimeseriesPointDto: {
            /**
             * Format: date-time
             * @description Bucket start (ISO timestamp, truncated to the interval).
             */
            ts: string;
            /** @description Findings detected in this bucket. */
            detected: number;
            /** @description Findings resolved in this bucket. */
            resolved: number;
            /** @description detected − resolved. */
            net: number;
        };
        TimeseriesResponseDto: {
            /** @description Bucket interval (day or week). */
            interval: string;
            /** Format: date-time */
            from: string;
            /** Format: date-time */
            to: string;
            points: components["schemas"]["TimeseriesPointDto"][];
        };
        SuppressionDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            scopeType: "cluster_on_workflow" | "finding" | "global_vex" | "package_on_account";
            /** @description Polymorphic reference to the suppressed target. */
            targetRef: {
                [key: string]: unknown;
            };
            /** @enum {string} */
            reason: "false_positive" | "fix_started" | "no_bandwidth" | "not_affected" | "not_used" | "tolerable_risk" | "wont_fix";
            justification?: string | null;
            vexJustification?: string | null;
            actor?: string | null;
            /** Format: date-time */
            expiresAt?: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        SuppressionTargetRefDto: {
            /** Format: uuid */
            findingId?: string;
            /** Format: uuid */
            clusterId?: string;
            /** Format: uuid */
            workflowId?: string;
            /** Format: uuid */
            packageId?: string;
            canonicalId?: string;
        };
        CreateSuppressionDto: {
            /** @enum {string} */
            scopeType: "cluster_on_workflow" | "finding" | "global_vex" | "package_on_account";
            targetRef: components["schemas"]["SuppressionTargetRefDto"];
            /** @enum {string} */
            reason: "false_positive" | "fix_started" | "no_bandwidth" | "not_affected" | "not_used" | "tolerable_risk" | "wont_fix";
            justification?: string | null;
            /** @description CISA VEX justification code (for not_affected). */
            vexJustification?: string | null;
            actor?: string | null;
            /**
             * Format: date-time
             * @description ISO-8601 expiry; omit for a permanent suppression.
             */
            expiresAt?: string | null;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    GithubAppsController_list: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GithubAppDto"][];
                };
            };
        };
    };
    GithubAppsController_create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateGithubAppDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GithubAppDto"];
                };
            };
        };
    };
    GithubAppsController_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GithubAppDto"];
                };
            };
        };
    };
    GithubAppsController_remove: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    GithubAppsController_update: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateGithubAppDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GithubAppDto"];
                };
            };
        };
    };
    GithubAppsController_validate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GithubAppDto"];
                };
            };
        };
    };
    RepositoryController_listRepositories: {
        parameters: {
            query?: {
                /** @description Page size (default: 4, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 5). */
                sort?: ("ghCreatedAt:asc" | "ghCreatedAt:desc" | "ghName:asc" | "ghName:desc" | "ghPushedAt:asc" | "ghPushedAt:desc" | "ghUpdatedAt:asc" | "ghUpdatedAt:desc" | "id:asc" | "id:desc" | "ignored:asc" | "ignored:desc")[];
                /** @description [HARD] Filter accountId by eq */
                hardAccountIdEq?: string;
                /** @description [HARD] Filter accountId by in */
                hardAccountIdIn?: string;
                /** @description [HARD] Filter ghId by eq */
                hardGhIdEq?: string;
                /** @description [HARD] Filter id by eq */
                hardIdEq?: string;
                /** @description [SOFT] Filter deletedAt by isNull */
                softDeletedAtIsNull?: boolean;
                /** @description [SOFT] Filter deletedAt by isNotNull */
                softDeletedAtIsNotNull?: boolean;
                /** @description [SOFT] Filter deletedAt by eq */
                softDeletedAtEq?: string;
                /** @description [SOFT] Filter deletedAt by neq */
                softDeletedAtNeq?: string;
                /** @description [SOFT] Filter deletedAt by gt */
                softDeletedAtGt?: string;
                /** @description [SOFT] Filter deletedAt by gte */
                softDeletedAtGte?: string;
                /** @description [SOFT] Filter deletedAt by lt */
                softDeletedAtLt?: string;
                /** @description [SOFT] Filter deletedAt by lte */
                softDeletedAtLte?: string;
                /** @description [SOFT] Filter ghCreatedAt by eq */
                softGhCreatedAtEq?: string;
                /** @description [SOFT] Filter ghCreatedAt by neq */
                softGhCreatedAtNeq?: string;
                /** @description [SOFT] Filter ghCreatedAt by gt */
                softGhCreatedAtGt?: string;
                /** @description [SOFT] Filter ghCreatedAt by gte */
                softGhCreatedAtGte?: string;
                /** @description [SOFT] Filter ghCreatedAt by lt */
                softGhCreatedAtLt?: string;
                /** @description [SOFT] Filter ghCreatedAt by lte */
                softGhCreatedAtLte?: string;
                /** @description [SOFT] Filter ghFullName by eq */
                softGhFullNameEq?: string;
                /** @description [SOFT] Filter ghFullName by neq */
                softGhFullNameNeq?: string;
                /** @description [SOFT] Filter ghFullName by like (SQL LIKE with % wildcards) */
                softGhFullNameLike?: string;
                /** @description [SOFT] Filter ghFullName by ilike (case-insensitive LIKE) */
                softGhFullNameILike?: string;
                /** @description [SOFT] Filter ghFullName by contains (case-sensitive substring) */
                softGhFullNameContains?: string;
                /** @description [SOFT] Filter ghFullName by startsWith */
                softGhFullNameStartsWith?: string;
                /** @description [SOFT] Filter ghFullName by endsWith */
                softGhFullNameEndsWith?: string;
                /** @description [SOFT] Filter ghName by eq */
                softGhNameEq?: string;
                /** @description [SOFT] Filter ghName by neq */
                softGhNameNeq?: string;
                /** @description [SOFT] Filter ghName by like (SQL LIKE with % wildcards) */
                softGhNameLike?: string;
                /** @description [SOFT] Filter ghName by ilike (case-insensitive LIKE) */
                softGhNameILike?: string;
                /** @description [SOFT] Filter ghName by contains (case-sensitive substring) */
                softGhNameContains?: string;
                /** @description [SOFT] Filter ghName by startsWith */
                softGhNameStartsWith?: string;
                /** @description [SOFT] Filter ghName by endsWith */
                softGhNameEndsWith?: string;
                /** @description [SOFT] Filter ghPushedAt by eq */
                softGhPushedAtEq?: string;
                /** @description [SOFT] Filter ghPushedAt by neq */
                softGhPushedAtNeq?: string;
                /** @description [SOFT] Filter ghPushedAt by gt */
                softGhPushedAtGt?: string;
                /** @description [SOFT] Filter ghPushedAt by gte */
                softGhPushedAtGte?: string;
                /** @description [SOFT] Filter ghPushedAt by lt */
                softGhPushedAtLt?: string;
                /** @description [SOFT] Filter ghPushedAt by lte */
                softGhPushedAtLte?: string;
                /** @description [SOFT] Filter ghUpdatedAt by eq */
                softGhUpdatedAtEq?: string;
                /** @description [SOFT] Filter ghUpdatedAt by neq */
                softGhUpdatedAtNeq?: string;
                /** @description [SOFT] Filter ghUpdatedAt by gt */
                softGhUpdatedAtGt?: string;
                /** @description [SOFT] Filter ghUpdatedAt by gte */
                softGhUpdatedAtGte?: string;
                /** @description [SOFT] Filter ghUpdatedAt by lt */
                softGhUpdatedAtLt?: string;
                /** @description [SOFT] Filter ghUpdatedAt by lte */
                softGhUpdatedAtLte?: string;
                /** @description [SOFT] Filter ignored by eq */
                softIgnoredEq?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of RepositoryDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["RepositoryDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    RepositoryController_listBranches: {
        parameters: {
            query?: {
                /** @description Page size (default: 50, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: false) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("createdAt:asc" | "createdAt:desc" | "id:asc" | "id:desc" | "lastSeenAt:asc" | "lastSeenAt:desc" | "name:asc" | "name:desc" | "updatedAt:asc" | "updatedAt:desc")[];
                /** @description [HARD] Filter id by eq */
                hardIdEq?: string;
                /** @description [HARD] Filter repositoryId by eq */
                hardRepositoryIdEq?: string;
                /** @description [SOFT] Filter createdAt by eq */
                softCreatedAtEq?: string;
                /** @description [SOFT] Filter createdAt by neq */
                softCreatedAtNeq?: string;
                /** @description [SOFT] Filter createdAt by gt */
                softCreatedAtGt?: string;
                /** @description [SOFT] Filter createdAt by gte */
                softCreatedAtGte?: string;
                /** @description [SOFT] Filter createdAt by lt */
                softCreatedAtLt?: string;
                /** @description [SOFT] Filter createdAt by lte */
                softCreatedAtLte?: string;
                /** @description [SOFT] Filter deletedAt by isNull */
                softDeletedAtIsNull?: boolean;
                /** @description [SOFT] Filter deletedAt by isNotNull */
                softDeletedAtIsNotNull?: boolean;
                /** @description [SOFT] Filter deletedAt by eq */
                softDeletedAtEq?: string;
                /** @description [SOFT] Filter deletedAt by neq */
                softDeletedAtNeq?: string;
                /** @description [SOFT] Filter deletedAt by gt */
                softDeletedAtGt?: string;
                /** @description [SOFT] Filter deletedAt by gte */
                softDeletedAtGte?: string;
                /** @description [SOFT] Filter deletedAt by lt */
                softDeletedAtLt?: string;
                /** @description [SOFT] Filter deletedAt by lte */
                softDeletedAtLte?: string;
                /** @description [SOFT] Filter fullRef by eq */
                softFullRefEq?: string;
                /** @description [SOFT] Filter fullRef by neq */
                softFullRefNeq?: string;
                /** @description [SOFT] Filter fullRef by like (SQL LIKE with % wildcards) */
                softFullRefLike?: string;
                /** @description [SOFT] Filter fullRef by ilike (case-insensitive LIKE) */
                softFullRefILike?: string;
                /** @description [SOFT] Filter fullRef by contains (case-sensitive substring) */
                softFullRefContains?: string;
                /** @description [SOFT] Filter fullRef by startsWith */
                softFullRefStartsWith?: string;
                /** @description [SOFT] Filter fullRef by endsWith */
                softFullRefEndsWith?: string;
                /** @description [SOFT] Filter headSha by eq */
                softHeadShaEq?: string;
                /** @description [SOFT] Filter headSha by isNull */
                softHeadShaIsNull?: boolean;
                /** @description [SOFT] Filter headSha by isNotNull */
                softHeadShaIsNotNull?: boolean;
                /** @description [SOFT] Filter isDefault by eq */
                softIsDefaultEq?: boolean;
                /** @description [SOFT] Filter lastSeenAt by eq */
                softLastSeenAtEq?: string;
                /** @description [SOFT] Filter lastSeenAt by neq */
                softLastSeenAtNeq?: string;
                /** @description [SOFT] Filter lastSeenAt by gt */
                softLastSeenAtGt?: string;
                /** @description [SOFT] Filter lastSeenAt by gte */
                softLastSeenAtGte?: string;
                /** @description [SOFT] Filter lastSeenAt by lt */
                softLastSeenAtLt?: string;
                /** @description [SOFT] Filter lastSeenAt by lte */
                softLastSeenAtLte?: string;
                /** @description [SOFT] Filter name by eq */
                softNameEq?: string;
                /** @description [SOFT] Filter name by neq */
                softNameNeq?: string;
                /** @description [SOFT] Filter name by like (SQL LIKE with % wildcards) */
                softNameLike?: string;
                /** @description [SOFT] Filter name by ilike (case-insensitive LIKE) */
                softNameILike?: string;
                /** @description [SOFT] Filter name by contains (case-sensitive substring) */
                softNameContains?: string;
                /** @description [SOFT] Filter name by startsWith */
                softNameStartsWith?: string;
                /** @description [SOFT] Filter name by endsWith */
                softNameEndsWith?: string;
                /** @description [SOFT] Filter updatedAt by eq */
                softUpdatedAtEq?: string;
                /** @description [SOFT] Filter updatedAt by neq */
                softUpdatedAtNeq?: string;
                /** @description [SOFT] Filter updatedAt by gt */
                softUpdatedAtGt?: string;
                /** @description [SOFT] Filter updatedAt by gte */
                softUpdatedAtGte?: string;
                /** @description [SOFT] Filter updatedAt by lt */
                softUpdatedAtLt?: string;
                /** @description [SOFT] Filter updatedAt by lte */
                softUpdatedAtLte?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of RepositoryBranchDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["RepositoryBranchDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    RepositoryController_listMetadata: {
        parameters: {
            query?: {
                /** @description Page size (default: 50, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: false) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 1). */
                sort?: ("repositoryId:asc" | "repositoryId:desc")[];
                /** @description [HARD] Filter repositoryId by eq */
                hardRepositoryIdEq?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of RepositoryMetadataDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["RepositoryMetadataDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    StatusController_getStatus: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StatusSnapshotDto"];
                };
            };
        };
    };
    VulnerabilitiesController_list: {
        parameters: {
            query?: {
                /** @description Page size (default: 25, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("canonicalId:asc" | "canonicalId:desc" | "createdAt:asc" | "createdAt:desc" | "id:asc" | "id:desc" | "maxBaseScore:asc" | "maxBaseScore:desc" | "severity:asc" | "severity:desc" | "status:asc" | "status:desc" | "updatedAt:asc" | "updatedAt:desc")[];
                /** @description [HARD] Filter canonicalId by eq */
                hardCanonicalIdEq?: string;
                /** @description [HARD] Filter id by eq */
                hardIdEq?: string;
                /** @description [SOFT] Filter affected by eq */
                softAffectedEq?: boolean;
                /** @description [SOFT] Filter canonicalScheme by eq */
                softCanonicalSchemeEq?: string;
                /** @description [SOFT] Filter canonicalScheme by in (comma-separated values) */
                softCanonicalSchemeIn?: string;
                /** @description [SOFT] Filter epss by gte */
                softEpssGte?: number;
                /** @description [SOFT] Filter epss by lte */
                softEpssLte?: number;
                /** @description [SOFT] Filter maxBaseScore by gte */
                softMaxBaseScoreGte?: number;
                /** @description [SOFT] Filter maxBaseScore by lte */
                softMaxBaseScoreLte?: number;
                /** @description [SOFT] Filter severity by eq */
                softSeverityEq?: string;
                /** @description [SOFT] Filter severity by in (comma-separated values) */
                softSeverityIn?: string;
                /** @description [SOFT] Filter status by eq */
                softStatusEq?: string;
                /** @description [SOFT] Filter status by in (comma-separated values) */
                softStatusIn?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of VulnerabilityClusterDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["VulnerabilityClusterDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    VulnerabilitiesController_findings: {
        parameters: {
            query?: {
                /** @description Page size (default: 25, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("canonicalId:asc" | "canonicalId:desc" | "ecosystem:asc" | "ecosystem:desc" | "epss:asc" | "epss:desc" | "findingId:asc" | "findingId:desc" | "firstSeenAt:asc" | "firstSeenAt:desc" | "lastSeenAt:asc" | "lastSeenAt:desc" | "packageName:asc" | "packageName:desc" | "reachability:asc" | "reachability:desc" | "severity:asc" | "severity:desc")[];
                /** @description [HARD] Filter clusterId by eq */
                hardClusterIdEq?: string;
                /** @description [HARD] Filter clusterId by in */
                hardClusterIdIn?: string;
                /** @description [HARD] Filter packageId by eq */
                hardPackageIdEq?: string;
                /** @description [HARD] Filter packageId by in */
                hardPackageIdIn?: string;
                /** @description [HARD] Filter scopeId by eq */
                hardScopeIdEq?: string;
                /** @description [HARD] Filter scopeId by in */
                hardScopeIdIn?: string;
                /** @description [HARD] Filter workflowId by eq */
                hardWorkflowIdEq?: string;
                /** @description [HARD] Filter workflowId by in */
                hardWorkflowIdIn?: string;
                /** @description [SOFT] Filter canonicalId by eq */
                softCanonicalIdEq?: string;
                /** @description [SOFT] Filter canonicalId by contains (case-sensitive substring) */
                softCanonicalIdContains?: string;
                /** @description [SOFT] Filter depScope by eq */
                softDepScopeEq?: string;
                /** @description [SOFT] Filter depScope by in (comma-separated values) */
                softDepScopeIn?: string;
                /** @description [SOFT] Filter ecosystem by eq */
                softEcosystemEq?: string;
                /** @description [SOFT] Filter ecosystem by in (comma-separated values) */
                softEcosystemIn?: string;
                /** @description [SOFT] Filter isFixable by eq */
                softIsFixableEq?: boolean;
                /** @description [SOFT] Filter packageName by eq */
                softPackageNameEq?: string;
                /** @description [SOFT] Filter packageName by contains (case-sensitive substring) */
                softPackageNameContains?: string;
                /** @description [SOFT] Filter purlBase by eq */
                softPurlBaseEq?: string;
                /** @description [SOFT] Filter purlBase by contains (case-sensitive substring) */
                softPurlBaseContains?: string;
                /** @description [SOFT] Filter reachability by eq */
                softReachabilityEq?: string;
                /** @description [SOFT] Filter reachability by in (comma-separated values) */
                softReachabilityIn?: string;
                /** @description [SOFT] Filter relationship by eq */
                softRelationshipEq?: string;
                /** @description [SOFT] Filter relationship by in (comma-separated values) */
                softRelationshipIn?: string;
                /** @description [SOFT] Filter severity by eq */
                softSeverityEq?: string;
                /** @description [SOFT] Filter severity by in (comma-separated values) */
                softSeverityIn?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of CurrentFindingDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["CurrentFindingDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    VulnerabilitiesController_detail: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VulnerabilityClusterDetailDto"];
                };
            };
        };
    };
    PackagesController_list: {
        parameters: {
            query?: {
                /** @description Page size (default: 25, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("createdAt:asc" | "createdAt:desc" | "id:asc" | "id:desc" | "name:asc" | "name:desc")[];
                /** @description [HARD] Filter id by eq */
                hardIdEq?: string;
                /** @description [HARD] Filter purlBase by eq */
                hardPurlBaseEq?: string;
                /** @description [SOFT] Filter ecosystem by eq */
                softEcosystemEq?: string;
                /** @description [SOFT] Filter ecosystem by in (comma-separated values) */
                softEcosystemIn?: string;
                /** @description [SOFT] Filter name by eq */
                softNameEq?: string;
                /** @description [SOFT] Filter name by contains (case-sensitive substring) */
                softNameContains?: string;
                /** @description [SOFT] Filter name by startsWith */
                softNameStartsWith?: string;
                /** @description [SOFT] Filter purlBase by eq */
                softPurlBaseEq?: string;
                /** @description [SOFT] Filter purlBase by contains (case-sensitive substring) */
                softPurlBaseContains?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of PackageDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["PackageDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    PackagesController_findings: {
        parameters: {
            query?: {
                /** @description Page size (default: 25, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("canonicalId:asc" | "canonicalId:desc" | "ecosystem:asc" | "ecosystem:desc" | "epss:asc" | "epss:desc" | "findingId:asc" | "findingId:desc" | "firstSeenAt:asc" | "firstSeenAt:desc" | "lastSeenAt:asc" | "lastSeenAt:desc" | "packageName:asc" | "packageName:desc" | "reachability:asc" | "reachability:desc" | "severity:asc" | "severity:desc")[];
                /** @description [HARD] Filter clusterId by eq */
                hardClusterIdEq?: string;
                /** @description [HARD] Filter clusterId by in */
                hardClusterIdIn?: string;
                /** @description [HARD] Filter packageId by eq */
                hardPackageIdEq?: string;
                /** @description [HARD] Filter packageId by in */
                hardPackageIdIn?: string;
                /** @description [HARD] Filter scopeId by eq */
                hardScopeIdEq?: string;
                /** @description [HARD] Filter scopeId by in */
                hardScopeIdIn?: string;
                /** @description [HARD] Filter workflowId by eq */
                hardWorkflowIdEq?: string;
                /** @description [HARD] Filter workflowId by in */
                hardWorkflowIdIn?: string;
                /** @description [SOFT] Filter canonicalId by eq */
                softCanonicalIdEq?: string;
                /** @description [SOFT] Filter canonicalId by contains (case-sensitive substring) */
                softCanonicalIdContains?: string;
                /** @description [SOFT] Filter depScope by eq */
                softDepScopeEq?: string;
                /** @description [SOFT] Filter depScope by in (comma-separated values) */
                softDepScopeIn?: string;
                /** @description [SOFT] Filter ecosystem by eq */
                softEcosystemEq?: string;
                /** @description [SOFT] Filter ecosystem by in (comma-separated values) */
                softEcosystemIn?: string;
                /** @description [SOFT] Filter isFixable by eq */
                softIsFixableEq?: boolean;
                /** @description [SOFT] Filter packageName by eq */
                softPackageNameEq?: string;
                /** @description [SOFT] Filter packageName by contains (case-sensitive substring) */
                softPackageNameContains?: string;
                /** @description [SOFT] Filter purlBase by eq */
                softPurlBaseEq?: string;
                /** @description [SOFT] Filter purlBase by contains (case-sensitive substring) */
                softPurlBaseContains?: string;
                /** @description [SOFT] Filter reachability by eq */
                softReachabilityEq?: string;
                /** @description [SOFT] Filter reachability by in (comma-separated values) */
                softReachabilityIn?: string;
                /** @description [SOFT] Filter relationship by eq */
                softRelationshipEq?: string;
                /** @description [SOFT] Filter relationship by in (comma-separated values) */
                softRelationshipIn?: string;
                /** @description [SOFT] Filter severity by eq */
                softSeverityEq?: string;
                /** @description [SOFT] Filter severity by in (comma-separated values) */
                softSeverityIn?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of CurrentFindingDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["CurrentFindingDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    PackagesController_detail: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PackageDetailDto"];
                };
            };
        };
    };
    FindingsController_list: {
        parameters: {
            query?: {
                /** @description Page size (default: 25, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("canonicalId:asc" | "canonicalId:desc" | "ecosystem:asc" | "ecosystem:desc" | "epss:asc" | "epss:desc" | "findingId:asc" | "findingId:desc" | "firstSeenAt:asc" | "firstSeenAt:desc" | "lastSeenAt:asc" | "lastSeenAt:desc" | "packageName:asc" | "packageName:desc" | "reachability:asc" | "reachability:desc" | "severity:asc" | "severity:desc")[];
                /** @description [HARD] Filter clusterId by eq */
                hardClusterIdEq?: string;
                /** @description [HARD] Filter clusterId by in */
                hardClusterIdIn?: string;
                /** @description [HARD] Filter packageId by eq */
                hardPackageIdEq?: string;
                /** @description [HARD] Filter packageId by in */
                hardPackageIdIn?: string;
                /** @description [HARD] Filter scopeId by eq */
                hardScopeIdEq?: string;
                /** @description [HARD] Filter scopeId by in */
                hardScopeIdIn?: string;
                /** @description [HARD] Filter workflowId by eq */
                hardWorkflowIdEq?: string;
                /** @description [HARD] Filter workflowId by in */
                hardWorkflowIdIn?: string;
                /** @description [SOFT] Filter canonicalId by eq */
                softCanonicalIdEq?: string;
                /** @description [SOFT] Filter canonicalId by contains (case-sensitive substring) */
                softCanonicalIdContains?: string;
                /** @description [SOFT] Filter depScope by eq */
                softDepScopeEq?: string;
                /** @description [SOFT] Filter depScope by in (comma-separated values) */
                softDepScopeIn?: string;
                /** @description [SOFT] Filter ecosystem by eq */
                softEcosystemEq?: string;
                /** @description [SOFT] Filter ecosystem by in (comma-separated values) */
                softEcosystemIn?: string;
                /** @description [SOFT] Filter isFixable by eq */
                softIsFixableEq?: boolean;
                /** @description [SOFT] Filter packageName by eq */
                softPackageNameEq?: string;
                /** @description [SOFT] Filter packageName by contains (case-sensitive substring) */
                softPackageNameContains?: string;
                /** @description [SOFT] Filter purlBase by eq */
                softPurlBaseEq?: string;
                /** @description [SOFT] Filter purlBase by contains (case-sensitive substring) */
                softPurlBaseContains?: string;
                /** @description [SOFT] Filter reachability by eq */
                softReachabilityEq?: string;
                /** @description [SOFT] Filter reachability by in (comma-separated values) */
                softReachabilityIn?: string;
                /** @description [SOFT] Filter relationship by eq */
                softRelationshipEq?: string;
                /** @description [SOFT] Filter relationship by in (comma-separated values) */
                softRelationshipIn?: string;
                /** @description [SOFT] Filter severity by eq */
                softSeverityEq?: string;
                /** @description [SOFT] Filter severity by in (comma-separated values) */
                softSeverityIn?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of CurrentFindingDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["CurrentFindingDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    FindingsController_detail: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FindingDetailDto"];
                };
            };
        };
    };
    EnvironmentsController_listScopes: {
        parameters: {
            query?: {
                /** @description Page size (default: 50, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("createdAt:asc" | "createdAt:desc" | "id:asc" | "id:desc" | "scopeKey:asc" | "scopeKey:desc")[];
                /** @description [HARD] Filter id by eq */
                hardIdEq?: string;
                /** @description [HARD] Filter workflowId by eq */
                hardWorkflowIdEq?: string;
                /** @description [HARD] Filter workflowId by in */
                hardWorkflowIdIn?: string;
                /** @description [SOFT] Filter ecosystem by eq */
                softEcosystemEq?: string;
                /** @description [SOFT] Filter ecosystem by in (comma-separated values) */
                softEcosystemIn?: string;
                /** @description [SOFT] Filter scopeKey by eq */
                softScopeKeyEq?: string;
                /** @description [SOFT] Filter scopeKey by contains (case-sensitive substring) */
                softScopeKeyContains?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of ScanScopeListItemDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["ScanScopeListItemDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    EnvironmentsController_getScope: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScanScopeSummaryDto"];
                };
            };
        };
    };
    EnvironmentsController_scopeFindings: {
        parameters: {
            query?: {
                /** @description Page size (default: 25, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 3). */
                sort?: ("canonicalId:asc" | "canonicalId:desc" | "ecosystem:asc" | "ecosystem:desc" | "epss:asc" | "epss:desc" | "findingId:asc" | "findingId:desc" | "firstSeenAt:asc" | "firstSeenAt:desc" | "lastSeenAt:asc" | "lastSeenAt:desc" | "packageName:asc" | "packageName:desc" | "reachability:asc" | "reachability:desc" | "severity:asc" | "severity:desc")[];
                /** @description [HARD] Filter clusterId by eq */
                hardClusterIdEq?: string;
                /** @description [HARD] Filter clusterId by in */
                hardClusterIdIn?: string;
                /** @description [HARD] Filter packageId by eq */
                hardPackageIdEq?: string;
                /** @description [HARD] Filter packageId by in */
                hardPackageIdIn?: string;
                /** @description [HARD] Filter scopeId by eq */
                hardScopeIdEq?: string;
                /** @description [HARD] Filter scopeId by in */
                hardScopeIdIn?: string;
                /** @description [HARD] Filter workflowId by eq */
                hardWorkflowIdEq?: string;
                /** @description [HARD] Filter workflowId by in */
                hardWorkflowIdIn?: string;
                /** @description [SOFT] Filter canonicalId by eq */
                softCanonicalIdEq?: string;
                /** @description [SOFT] Filter canonicalId by contains (case-sensitive substring) */
                softCanonicalIdContains?: string;
                /** @description [SOFT] Filter depScope by eq */
                softDepScopeEq?: string;
                /** @description [SOFT] Filter depScope by in (comma-separated values) */
                softDepScopeIn?: string;
                /** @description [SOFT] Filter ecosystem by eq */
                softEcosystemEq?: string;
                /** @description [SOFT] Filter ecosystem by in (comma-separated values) */
                softEcosystemIn?: string;
                /** @description [SOFT] Filter isFixable by eq */
                softIsFixableEq?: boolean;
                /** @description [SOFT] Filter packageName by eq */
                softPackageNameEq?: string;
                /** @description [SOFT] Filter packageName by contains (case-sensitive substring) */
                softPackageNameContains?: string;
                /** @description [SOFT] Filter purlBase by eq */
                softPurlBaseEq?: string;
                /** @description [SOFT] Filter purlBase by contains (case-sensitive substring) */
                softPurlBaseContains?: string;
                /** @description [SOFT] Filter reachability by eq */
                softReachabilityEq?: string;
                /** @description [SOFT] Filter reachability by in (comma-separated values) */
                softReachabilityIn?: string;
                /** @description [SOFT] Filter relationship by eq */
                softRelationshipEq?: string;
                /** @description [SOFT] Filter relationship by in (comma-separated values) */
                softRelationshipIn?: string;
                /** @description [SOFT] Filter severity by eq */
                softSeverityEq?: string;
                /** @description [SOFT] Filter severity by in (comma-separated values) */
                softSeverityIn?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of CurrentFindingDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["CurrentFindingDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    EnvironmentsController_scopeTimeline: {
        parameters: {
            query?: {
                /** @description Page size (default: 50, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 2). */
                sort?: ("createdAt:asc" | "createdAt:desc" | "id:asc" | "id:desc")[];
                /** @description [HARD] Filter findingId by eq */
                hardFindingIdEq?: string;
                /** @description [HARD] Filter findingId by in */
                hardFindingIdIn?: string;
                /** @description [SOFT] Filter detected by eq */
                softDetectedEq?: boolean;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of FindingEventDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["FindingEventDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    DashboardController_summary: {
        parameters: {
            query?: {
                workflowId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DashboardSummaryDto"];
                };
            };
        };
    };
    DashboardController_sla: {
        parameters: {
            query?: {
                workflowId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SlaSummaryDto"];
                };
            };
        };
    };
    AnalyticsController_timeseries: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
                interval?: "day" | "week";
                workflowId?: string;
                ecosystem?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimeseriesResponseDto"];
                };
            };
        };
    };
    SuppressionsController_list: {
        parameters: {
            query?: {
                /** @description Page size (default: 50, max: 200) */
                limit?: number;
                /** @description Opaque HMAC-signed cursor for pagination (get from nextCursor/prevCursor in response) */
                cursor?: string;
                /** @description Include total count in response (may impact performance, default: true) */
                includeTotal?: boolean;
                /** @description Include remaining items count from current cursor (may impact performance, default: false) */
                includeRemaining?: boolean;
                /** @description Sort by one or more field:direction combinations (select from dropdown). Can specify multiple times for multi-column sorting (max: 2). */
                sort?: ("createdAt:asc" | "createdAt:desc" | "id:asc" | "id:desc")[];
                /** @description [HARD] Filter id by eq */
                hardIdEq?: string;
                /** @description [SOFT] Filter expiresAt by isNull */
                softExpiresAtIsNull?: boolean;
                /** @description [SOFT] Filter expiresAt by isNotNull */
                softExpiresAtIsNotNull?: boolean;
                /** @description [SOFT] Filter expiresAt by gt */
                softExpiresAtGt?: string;
                /** @description [SOFT] Filter expiresAt by gte */
                softExpiresAtGte?: string;
                /** @description [SOFT] Filter expiresAt by lt */
                softExpiresAtLt?: string;
                /** @description [SOFT] Filter expiresAt by lte */
                softExpiresAtLte?: string;
                /** @description [SOFT] Filter reason by eq */
                softReasonEq?: string;
                /** @description [SOFT] Filter reason by in (comma-separated values) */
                softReasonIn?: string;
                /** @description [SOFT] Filter scopeType by eq */
                softScopeTypeEq?: string;
                /** @description [SOFT] Filter scopeType by in (comma-separated values) */
                softScopeTypeIn?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paginated list of SuppressionDto with navigation cursors */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Array of items for this page */
                        data: components["schemas"]["SuppressionDto"][];
                        meta: {
                            /**
                             * @description Actual number of items returned
                             * @example 50
                             */
                            count: number;
                            /**
                             * @description Applied filters with their operations and values
                             * @example [
                             *       "ignored:eq:false",
                             *       "ghName:contains:monitor"
                             *     ]
                             */
                            filtersApplied: string[];
                            /**
                             * @description Whether there are more items after this page
                             * @example true
                             */
                            hasNext: boolean;
                            /**
                             * @description Whether there are items before this page
                             * @example false
                             */
                            hasPrev: boolean;
                            /**
                             * @description Requested page size
                             * @example 50
                             */
                            limit: number;
                            /**
                             * @description Opaque HMAC-signed cursor for next page (only present if hasNext is true)
                             * @example eyJ2IjoxLCJzIjoicmVwb3NpdG9yaWVzOmxpc3Q6djEiLCJkIjoibmV4dCIsInMiOltbImNyZWF0ZWRBdCIsImRlc2MiXSxbImlkIiwiZGVzYyJdXSwidiI6WyIyMDI0LTAxLTE1VDEwOjMwOjAwLjAwMFoiLCI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiXSwicSI6ImFiYzEyM3h5ejc4OSIsImlhdCI6MTcwNTMyMDAwMH0.dGVzdF9zaWduYXR1cmU
                             */
                            nextCursor?: string | null;
                            /**
                             * @description Opaque HMAC-signed cursor for previous page (only present if hasPrev is true)
                             * @example null
                             */
                            prevCursor?: string | null;
                            /**
                             * @description Remaining items from current cursor position (only present if includeRemaining=true)
                             * @example 75
                             */
                            remaining?: number | null;
                            /**
                             * @description Applied sort configuration (normalized)
                             * @example [
                             *       "createdAt:desc",
                             *       "id:desc"
                             *     ]
                             */
                            sortApplied: string[];
                            /**
                             * @description Total item count across all pages (only present if includeTotal=true, always exact)
                             * @example 150
                             */
                            total?: number | null;
                        };
                    };
                };
            };
        };
    };
    SuppressionsController_create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateSuppressionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SuppressionDto"];
                };
            };
        };
    };
    SuppressionsController_revoke: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}

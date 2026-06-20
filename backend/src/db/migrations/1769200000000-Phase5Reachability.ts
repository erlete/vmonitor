import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 5 - Reachability projection.
 *
 * Re-creates the `current_findings` materialized view to project the
 * `finding.reachability` facet (populated by call-analysis for capable
 * ecosystems; `unknown` otherwise), and adds a helper index on it so the
 * findings list / dashboard can filter and break down by reachability. The
 * matview must be dropped + recreated because Postgres cannot add a column to an
 * existing materialized view in place.
 *
 * The `finding.reachability` column itself already exists (reserved since the
 * Phase 1 model); only the read projection changes. Additive otherwise.
 */
export class Phase5Reachability1769200000000 implements MigrationInterface {
  name = 'Phase5Reachability1769200000000';

  private readonly createView =
    `CREATE MATERIALIZED VIEW "current_findings" AS ` +
    `SELECT f."id" AS "finding_id", f."workflow_id", f."scope_id", f."package_id", f."cluster_id", ` +
    `f."ecosystem", f."detected_version", f."severity", f."relationship", f."dep_scope", ` +
    `f."fixed_version", f."is_fixable", f."reachability", f."first_seen_at", f."last_seen_at", ` +
    `p."name" AS "package_name", p."namespace" AS "package_namespace", p."purl_base", ` +
    `c."canonical_id", c."canonical_scheme", c."max_base_score", c."epss" ` +
    `FROM "finding" f ` +
    `JOIN "package" p ON p."id" = f."package_id" ` +
    `JOIN "vulnerability_cluster" c ON c."id" = f."cluster_id" ` +
    `WHERE f."state" = 'open'::"public"."finding_state_enum" ` +
    `WITH DATA`;

  // The Phase 3 view definition (no reachability column) - for `down()`.
  private readonly createViewLegacy =
    `CREATE MATERIALIZED VIEW "current_findings" AS ` +
    `SELECT f."id" AS "finding_id", f."workflow_id", f."scope_id", f."package_id", f."cluster_id", ` +
    `f."ecosystem", f."detected_version", f."severity", f."relationship", f."dep_scope", ` +
    `f."fixed_version", f."is_fixable", f."first_seen_at", f."last_seen_at", ` +
    `p."name" AS "package_name", p."namespace" AS "package_namespace", p."purl_base", ` +
    `c."canonical_id", c."canonical_scheme", c."max_base_score", c."epss" ` +
    `FROM "finding" f ` +
    `JOIN "package" p ON p."id" = f."package_id" ` +
    `JOIN "vulnerability_cluster" c ON c."id" = f."cluster_id" ` +
    `WHERE f."state" = 'open'::"public"."finding_state_enum" ` +
    `WITH DATA`;

  private async recreateIndexes(
    queryRunner: QueryRunner,
    withReachability: boolean,
  ): Promise<void> {
    // Unique index is required for REFRESH MATERIALIZED VIEW CONCURRENTLY.
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_current_findings_finding" ON "current_findings" ("finding_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_current_findings_workflow" ON "current_findings" ("workflow_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_current_findings_severity" ON "current_findings" ("severity")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_current_findings_cluster" ON "current_findings" ("cluster_id")`,
    );
    if (withReachability) {
      await queryRunner.query(
        `CREATE INDEX "IDX_current_findings_reachability" ON "current_findings" ("reachability")`,
      );
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Dropping the matview drops its dependent indexes automatically.
    await queryRunner.query(`DROP MATERIALIZED VIEW "current_findings"`);
    await queryRunner.query(this.createView);
    await this.recreateIndexes(queryRunner, true);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP MATERIALIZED VIEW "current_findings"`);
    await queryRunner.query(this.createViewLegacy);
    await this.recreateIndexes(queryRunner, false);
  }
}

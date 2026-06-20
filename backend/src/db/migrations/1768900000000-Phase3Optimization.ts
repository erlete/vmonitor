import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 3 - Optimization layer.
 *
 * Additive migration that introduces:
 * - the content-addressed scan cache (`scan_cache`) - fleet-wide reuse of a
 *   lockfile's match result, keyed by `(lockfile_hash, ecosystem, snapshot_id,
 *   engine_version)`;
 * - per-scope incremental markers on `scan_scope` (`last_lockfile_hash`,
 *   `last_snapshot_id`) for the unchanged-scope short-circuit;
 * - hot-path indexes: partial indexes on open findings and a BRIN index on the
 *   append-only `finding_event` timeline;
 * - the `current_findings` materialized view for fast open-finding reads
 *   (refreshed by the scheduled job), with a unique index enabling concurrent
 *   refresh.
 *
 * All objects are additive; nothing in the Phase 1/2 model changes shape.
 */
export class Phase3Optimization1768900000000 implements MigrationInterface {
  name = 'Phase3Optimization1768900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // region scan_scope incremental markers
    await queryRunner.query(
      `ALTER TABLE "scan_scope" ADD "last_lockfile_hash" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "scan_scope" ADD "last_snapshot_id" uuid`,
    );
    // endregion scan_scope incremental markers

    // region scan_cache
    await queryRunner.query(
      `CREATE TABLE "scan_cache" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "lockfile_hash" text NOT NULL, "ecosystem" text NOT NULL, "snapshot_id" uuid NOT NULL, "engine_version" text NOT NULL, "findings" jsonb NOT NULL DEFAULT '[]', "component_count" integer NOT NULL DEFAULT 0, "finding_count" integer NOT NULL DEFAULT 0, "hit_count" integer NOT NULL DEFAULT 0, CONSTRAINT "PK_scan_cache" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_scan_cache_key" ON "scan_cache" ("lockfile_hash", "ecosystem", "snapshot_id", "engine_version")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_scan_cache_snapshot" ON "scan_cache" ("snapshot_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "scan_cache" ADD CONSTRAINT "FK_scan_cache_snapshot" FOREIGN KEY ("snapshot_id") REFERENCES "advisory_db_snapshot"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    // endregion scan_cache

    // region hot-path indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_finding_open" ON "finding" ("workflow_id", "scope_id") WHERE "state" = 'open'::"public"."finding_state_enum"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_finding_open_cluster" ON "finding" ("cluster_id") WHERE "state" = 'open'::"public"."finding_state_enum"`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_finding_event_created_at_brin" ON "finding_event" USING BRIN ("created_at")`,
    );
    // endregion hot-path indexes

    // region current_findings materialized view
    await queryRunner.query(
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
        `WITH DATA`,
    );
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
    // endregion current_findings materialized view
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // region current_findings materialized view
    await queryRunner.query(
      `DROP INDEX "public"."IDX_current_findings_cluster"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_current_findings_severity"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_current_findings_workflow"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_current_findings_finding"`,
    );
    await queryRunner.query(`DROP MATERIALIZED VIEW "current_findings"`);
    // endregion current_findings materialized view

    // region hot-path indexes
    await queryRunner.query(
      `DROP INDEX "public"."IDX_finding_event_created_at_brin"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_finding_open_cluster"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_finding_open"`);
    // endregion hot-path indexes

    // region scan_cache
    await queryRunner.query(
      `ALTER TABLE "scan_cache" DROP CONSTRAINT "FK_scan_cache_snapshot"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_scan_cache_snapshot"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_scan_cache_key"`);
    await queryRunner.query(`DROP TABLE "scan_cache"`);
    // endregion scan_cache

    // region scan_scope incremental markers
    await queryRunner.query(
      `ALTER TABLE "scan_scope" DROP COLUMN "last_snapshot_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "scan_scope" DROP COLUMN "last_lockfile_hash"`,
    );
    // endregion scan_scope incremental markers
  }
}

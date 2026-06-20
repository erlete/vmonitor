import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 5b - EPSS enrichment.
 *
 * Additive migration adding the `epss` lookup table (one row per CVE, refreshed
 * daily). EPSS values are denormalized onto `vulnerability_cluster`
 * (`epss` / `epss_percentile` / `epss_date`, already present from Phase 1) by
 * the {@link EpssService} after each refresh, and surface through the existing
 * `current_findings` materialized view. Nothing in the existing model changes
 * shape.
 */
export class Phase5EpssEnrichment1769100000000 implements MigrationInterface {
  name = 'Phase5EpssEnrichment1769100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "epss" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "cve" text NOT NULL, "epss" double precision NOT NULL, "percentile" double precision NOT NULL, "score_date" date NOT NULL, CONSTRAINT "PK_epss" PRIMARY KEY ("cve"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_epss_epss" ON "epss" ("epss")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_epss_epss"`);
    await queryRunner.query(`DROP TABLE "epss"`);
  }
}

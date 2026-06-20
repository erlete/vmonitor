import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds the `github_app` table so GitHub App credentials (appId, internal key,
 * encrypted private key + webhook secret) are managed at runtime instead of via
 * `GITHUB_APPS_JSON` + on-disk PEM files.
 */
export class AddGithubApp1769300000000 implements MigrationInterface {
  name = 'AddGithubApp1769300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "github_app" (` +
        `"created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), ` +
        `"updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), ` +
        `"id" uuid NOT NULL DEFAULT uuid_generate_v4(), ` +
        `"key" character varying(64) NOT NULL, ` +
        `"app_id" character varying(32) NOT NULL, ` +
        `"name" character varying(255) NOT NULL, ` +
        `"private_key_enc" text NOT NULL, ` +
        `"webhook_secret_enc" text NOT NULL, ` +
        `"fingerprint" character varying(64), ` +
        `"enabled" boolean NOT NULL DEFAULT true, ` +
        `"last_validated_at" TIMESTAMP WITH TIME ZONE, ` +
        `CONSTRAINT "PK_github_app" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_github_app_key" ON "github_app" ("key")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_github_app_app_id" ON "github_app" ("app_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."UQ_github_app_app_id"`);
    await queryRunner.query(`DROP INDEX "public"."UQ_github_app_key"`);
    await queryRunner.query(`DROP TABLE "github_app"`);
  }
}

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Auto1768694138249 implements MigrationInterface {
  name = 'Auto1768694138249';

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "repository" DROP CONSTRAINT "FK_1fbb05edf8af9212aaf0f31ba49"`,
    );
    await queryRunner.query(
      `ALTER TABLE "repository_metadata" DROP CONSTRAINT "FK_6e5effcf00ac38b868c59d269d6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "repository_branch" DROP CONSTRAINT "FK_6d2ff95a29502134564035b5a17"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "FK_bc8933676ae69e2f9b271360726"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "FK_291961f7dd0fa631223b1122281"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "FK_a197b93511d710fdfa6a90828ee"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_run" DROP CONSTRAINT "FK_8df419d2ebb0c789169a8a7a4e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_artifact" DROP CONSTRAINT "FK_88ae3b40a4618e546a870052149"`,
    );
    await queryRunner.query(
      `ALTER TABLE "vulnerability_detection" DROP CONSTRAINT "FK_13707fe2c51f7a13ac19a250368"`,
    );
    await queryRunner.query(
      `ALTER TABLE "vulnerability_detection_event" DROP CONSTRAINT "FK_068462a95c51f1f5f17aaaac338"`,
    );
    await queryRunner.query(`DROP TABLE "verification"`);
    await queryRunner.query(`DROP TYPE "public"."Language"`);
    await queryRunner.query(`COMMENT ON TABLE "user" IS NULL`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TYPE "public"."Language"`);
    await queryRunner.query(`DROP TYPE "public"."Role"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_repository_account_id_gh_id"`,
    );
    await queryRunner.query(`DROP TABLE "repository"`);
    await queryRunner.query(
      `DROP TYPE "public"."repository_ignore_reason_enum"`,
    );
    await queryRunner.query(`DROP TABLE "repository_metadata"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f6ff88643e3131c4219bedfc15"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2dcc8d11dc8b52607eb9ac7e39"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b671dbddbea96866620766c37a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6d2ff95a29502134564035b5a1"`,
    );
    await queryRunner.query(`DROP TABLE "repository_branch"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a9d6e8146ac15a7d8243962933"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a74f0b4703bd67d1e04808c387"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_eeff4a72d257d369de177b247b"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3e45f124f5114761fcc5115e01"`,
    );
    await queryRunner.query(`DROP TABLE "github_account"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ae15a3fbc829366bdd5ff7b18e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bc8933676ae69e2f9b27136072"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_291961f7dd0fa631223b112228"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a197b93511d710fdfa6a90828e"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2f80e7c879e80dc1c5b4b9282c"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8115091fc502eac42ae91829c7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fcfc667a4a6e612ec4c5e06306"`,
    );
    await queryRunner.query(`DROP TABLE "workflow"`);
    await queryRunner.query(`DROP TYPE "public"."workflow_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8df419d2ebb0c789169a8a7a4e"`,
    );
    await queryRunner.query(`DROP TABLE "workflow_run"`);
    await queryRunner.query(`DROP TYPE "public"."workflow_run_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_01eaa30c1c4d504a3482daff8b"`,
    );
    await queryRunner.query(`DROP TABLE "workflow_artifact"`);
    await queryRunner.query(`DROP TYPE "public"."workflow_artifact_type_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5ce7fbb87d674dcb5f150e9336"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f4bc33f590f194bec7bc875935"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0e887f547291c55f9f66811b9a"`,
    );
    await queryRunner.query(`DROP TABLE "vulnerability"`);
    await queryRunner.query(`DROP TYPE "public"."vulnerability_severity_enum"`);
    await queryRunner.query(`DROP TYPE "public"."vulnerability_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_603f29ad569187aeadbc469192"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9eb156eaf58181abbf65c53f10"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c1839bc57ca316e80f25976f23"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3994e6fd09e79a8af1b61e5d25"`,
    );
    await queryRunner.query(`DROP TABLE "vulnerability_detection"`);
    await queryRunner.query(
      `DROP TYPE "public"."vulnerability_detection_status_enum"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d180b19b5f7c1feb062e261531"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_07fca4a0ecc81f2d88f3b823c7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ed6397f5eafc5e65daf3455a1d"`,
    );
    await queryRunner.query(`DROP TABLE "vulnerability_detection_event"`);
    await queryRunner.query(
      `DROP TYPE "public"."vulnerability_detection_event_status_after_enum"`,
    );
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."vulnerability_detection_event_status_after_enum" AS ENUM('active', 'resolved')`,
    );
    await queryRunner.query(
      `CREATE TABLE "vulnerability_detection_event" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "env_key" text NOT NULL, "scope_key" text NOT NULL, "run_id" uuid NOT NULL, "sha" text NOT NULL, "detected" boolean NOT NULL, "status_after" "public"."vulnerability_detection_event_status_after_enum" NOT NULL, "details" jsonb, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "detectionId" uuid NOT NULL, CONSTRAINT "PK_0bf5a4ef457465b5c01a86f85f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ed6397f5eafc5e65daf3455a1d" ON "vulnerability_detection_event" ("created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_07fca4a0ecc81f2d88f3b823c7" ON "vulnerability_detection_event" ("env_key", "scope_key") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_d180b19b5f7c1feb062e261531" ON "vulnerability_detection_event" ("detectionId", "run_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."vulnerability_detection_status_enum" AS ENUM('active', 'resolved')`,
    );
    await queryRunner.query(
      `CREATE TABLE "vulnerability_detection" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "env_key" text NOT NULL, "scope_key" text NOT NULL, "status" "public"."vulnerability_detection_status_enum" NOT NULL DEFAULT 'active', "first_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "last_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "last_evaluated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "resolved_at" TIMESTAMP WITH TIME ZONE, "last_run_id" uuid, "last_sha" text, "context" jsonb, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "vulnerabilityId" uuid NOT NULL, CONSTRAINT "PK_e89068407e08fd4f8516b53d5e6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_3994e6fd09e79a8af1b61e5d25" ON "vulnerability_detection" ("env_key", "scope_key", "vulnerabilityId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c1839bc57ca316e80f25976f23" ON "vulnerability_detection" ("vulnerabilityId", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9eb156eaf58181abbf65c53f10" ON "vulnerability_detection" ("env_key", "scope_key", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_603f29ad569187aeadbc469192" ON "vulnerability_detection" ("env_key", "scope_key") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."vulnerability_status_enum" AS ENUM('active', 'resolved')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."vulnerability_severity_enum" AS ENUM('info', 'low', 'moderate', 'high', 'critical')`,
    );
    await queryRunner.query(
      `CREATE TABLE "vulnerability" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" text NOT NULL, "status" "public"."vulnerability_status_enum" NOT NULL DEFAULT 'active', "severity" "public"."vulnerability_severity_enum" NOT NULL, "payload" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0d1b35aef20e00b7b907cca7358" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0e887f547291c55f9f66811b9a" ON "vulnerability" ("severity") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f4bc33f590f194bec7bc875935" ON "vulnerability" ("status") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5ce7fbb87d674dcb5f150e9336" ON "vulnerability" ("key") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_artifact_type_enum" AS ENUM('node_audit', 'node_deps_scan')`,
    );
    await queryRunner.query(
      `CREATE TABLE "workflow_artifact" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "run_id" uuid NOT NULL, "type" "public"."workflow_artifact_type_enum" NOT NULL, "path" text NOT NULL DEFAULT '.', "payload" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_cf95793b4fb2e90a37517f74c83" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_01eaa30c1c4d504a3482daff8b" ON "workflow_artifact" ("run_id", "type") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_run_status_enum" AS ENUM('waiting', 'queued', 'running', 'success', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "workflow_run" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sha" text, "workflow_id" uuid NOT NULL, "status" "public"."workflow_run_status_enum" NOT NULL DEFAULT 'waiting', "error" text, "started_at" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5eeab3a6efe96a3f39044534a03" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8df419d2ebb0c789169a8a7a4e" ON "workflow_run" ("workflow_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."workflow_status_enum" AS ENUM('waiting', 'queued', 'running', 'success', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "workflow" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "account_id" uuid NOT NULL, "repository_id" uuid NOT NULL, "ref_id" uuid NOT NULL, "status" "public"."workflow_status_enum" NOT NULL DEFAULT 'waiting', "target_sha" text, "last_sha" text, "last_run_id" uuid, "last_success_run_id" uuid, "last_failed_run_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "REL_a197b93511d710fdfa6a90828e" UNIQUE ("last_run_id"), CONSTRAINT "REL_291961f7dd0fa631223b112228" UNIQUE ("last_success_run_id"), CONSTRAINT "REL_bc8933676ae69e2f9b27136072" UNIQUE ("last_failed_run_id"), CONSTRAINT "PK_eb5e4cc1a9ef2e94805b676751b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fcfc667a4a6e612ec4c5e06306" ON "workflow" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8115091fc502eac42ae91829c7" ON "workflow" ("repository_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2f80e7c879e80dc1c5b4b9282c" ON "workflow" ("ref_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a197b93511d710fdfa6a90828e" ON "workflow" ("last_run_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_291961f7dd0fa631223b112228" ON "workflow" ("last_success_run_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bc8933676ae69e2f9b27136072" ON "workflow" ("last_failed_run_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ae15a3fbc829366bdd5ff7b18e" ON "workflow" ("account_id", "repository_id", "ref_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "github_account" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "gh_account_id" bigint NOT NULL, "gh_account_login" character varying(255) NOT NULL, "gh_account_type" character varying(32) NOT NULL, "gh_app_id" character varying(32) NOT NULL, "gh_app_key" character varying(64) NOT NULL, "gh_app_installation_id" character varying(32) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "uninstalled_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_bbe9febbcdea1c7725946fa4079" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_3e45f124f5114761fcc5115e01" ON "github_account" ("gh_account_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_eeff4a72d257d369de177b247b" ON "github_account" ("gh_account_login") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a74f0b4703bd67d1e04808c387" ON "github_account" ("gh_app_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_a9d6e8146ac15a7d8243962933" ON "github_account" ("gh_app_key") `,
    );
    await queryRunner.query(
      `CREATE TABLE "repository_branch" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "repository_id" uuid NOT NULL, "name" character varying(256) NOT NULL, "full_ref" character varying(512) NOT NULL, "head_sha" text, "is_default" boolean NOT NULL DEFAULT false, "last_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "CHK_1e99f628a3b8458340d2ec7a0d" CHECK (full_ref LIKE 'refs/heads/%'), CONSTRAINT "PK_06ac039d2f987f00e17954f83b9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6d2ff95a29502134564035b5a1" ON "repository_branch" ("repository_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b671dbddbea96866620766c37a" ON "repository_branch" ("repository_id", "name") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2dcc8d11dc8b52607eb9ac7e39" ON "repository_branch" ("repository_id", "deleted_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_f6ff88643e3131c4219bedfc15" ON "repository_branch" ("repository_id", "full_ref") `,
    );
    await queryRunner.query(
      `CREATE TABLE "repository_metadata" ("repository_id" uuid NOT NULL, "payload" jsonb NOT NULL, CONSTRAINT "PK_6e5effcf00ac38b868c59d269d6" PRIMARY KEY ("repository_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."repository_ignore_reason_enum" AS ENUM('ARCHIVED', 'UNARCHIVED', 'DISABLED', 'ENABLED', 'MANUAL', 'DELETED', 'NO_BRANCHES')`,
    );
    await queryRunner.query(
      `CREATE TABLE "repository" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ignored" boolean NOT NULL DEFAULT false, "ignore_reason" "public"."repository_ignore_reason_enum", "account_id" uuid NOT NULL, "gh_id" bigint NOT NULL, "gh_name" text NOT NULL, "gh_full_name" text NOT NULL, "gh_created_at" TIMESTAMP WITH TIME ZONE, "gh_updated_at" TIMESTAMP WITH TIME ZONE, "gh_pushed_at" TIMESTAMP WITH TIME ZONE, "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_b842c26651c6fc0b9ccd1c530e2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_repository_account_id_gh_id" ON "repository" ("account_id", "gh_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."Role" AS ENUM('super_admin', 'admin', 'user', 'free')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."Language" AS ENUM('en', 'es')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" SERIAL NOT NULL, "email" character varying(512) NOT NULL, "name" character varying(512), "password" character varying(512) NOT NULL, "role" "public"."Role" NOT NULL DEFAULT 'free', "language" "public"."Language" NOT NULL DEFAULT 'en', "avatar_filename" character varying(512), CONSTRAINT "UQ_e12875dfb3b1d92d7d7c5377e22" UNIQUE ("email"), CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id")); COMMENT ON COLUMN "user"."created_at" IS 'Creation date of the entity with timezone'; COMMENT ON COLUMN "user"."updated_at" IS 'Update date of the entity with timezone'; COMMENT ON COLUMN "user"."id" IS 'Identificador único del usuario'; COMMENT ON COLUMN "user"."email" IS 'Correo electrónico único del usuario'; COMMENT ON COLUMN "user"."name" IS 'Nombre del usuario'; COMMENT ON COLUMN "user"."password" IS 'Contraseña del usuario (no seleccionable por defecto por seguridad)'; COMMENT ON COLUMN "user"."role" IS 'Rol asignado al usuario en el sistema'; COMMENT ON COLUMN "user"."language" IS 'Idioma preferido del usuario'; COMMENT ON COLUMN "user"."avatar_filename" IS 'Nombre del archivo del avatar del usuario'`,
    );
    await queryRunner.query(
      `COMMENT ON TABLE "user" IS 'Entidad que representa a un usuario verificado en el sistema'`,
    );
    await queryRunner.query(
      `CREATE TABLE "verification" ("id" SERIAL NOT NULL, "senderEmail" character varying, "acceptedAt" date, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE DEFAULT now(), "language" "public"."Language" NOT NULL DEFAULT 'en', "name" character varying, "password" character varying, "targetEmail" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "verificationToken" character varying NOT NULL, CONSTRAINT "PK_f7e3a90ca384e71d6e2e93bb340" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "vulnerability_detection_event" ADD CONSTRAINT "FK_068462a95c51f1f5f17aaaac338" FOREIGN KEY ("detectionId") REFERENCES "vulnerability_detection"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "vulnerability_detection" ADD CONSTRAINT "FK_13707fe2c51f7a13ac19a250368" FOREIGN KEY ("vulnerabilityId") REFERENCES "vulnerability"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_artifact" ADD CONSTRAINT "FK_88ae3b40a4618e546a870052149" FOREIGN KEY ("run_id") REFERENCES "workflow_run"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow_run" ADD CONSTRAINT "FK_8df419d2ebb0c789169a8a7a4e1" FOREIGN KEY ("workflow_id") REFERENCES "workflow"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "FK_a197b93511d710fdfa6a90828ee" FOREIGN KEY ("last_run_id") REFERENCES "workflow_run"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "FK_291961f7dd0fa631223b1122281" FOREIGN KEY ("last_success_run_id") REFERENCES "workflow_run"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "FK_bc8933676ae69e2f9b271360726" FOREIGN KEY ("last_failed_run_id") REFERENCES "workflow_run"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "repository_branch" ADD CONSTRAINT "FK_6d2ff95a29502134564035b5a17" FOREIGN KEY ("repository_id") REFERENCES "repository"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "repository_metadata" ADD CONSTRAINT "FK_6e5effcf00ac38b868c59d269d6" FOREIGN KEY ("repository_id") REFERENCES "repository"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "repository" ADD CONSTRAINT "FK_1fbb05edf8af9212aaf0f31ba49" FOREIGN KEY ("account_id") REFERENCES "github_account"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}

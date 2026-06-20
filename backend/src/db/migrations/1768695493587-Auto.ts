import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Auto1768695493587 implements MigrationInterface {
  name = 'Auto1768695493587';

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "FK_2f80e7c879e80dc1c5b4b9282cd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "FK_8115091fc502eac42ae91829c7d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "FK_fcfc667a4a6e612ec4c5e063063"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ae15a3fbc829366bdd5ff7b18e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" DROP CONSTRAINT "UQ_2f80e7c879e80dc1c5b4b9282cd"`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ae15a3fbc829366bdd5ff7b18e" ON "workflow" ("account_id", "ref_id", "repository_id") `,
    );
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ae15a3fbc829366bdd5ff7b18e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "UQ_2f80e7c879e80dc1c5b4b9282cd" UNIQUE ("ref_id")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ae15a3fbc829366bdd5ff7b18e" ON "workflow" ("account_id", "repository_id", "ref_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "FK_fcfc667a4a6e612ec4c5e063063" FOREIGN KEY ("account_id") REFERENCES "github_account"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "FK_8115091fc502eac42ae91829c7d" FOREIGN KEY ("repository_id") REFERENCES "repository"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workflow" ADD CONSTRAINT "FK_2f80e7c879e80dc1c5b4b9282cd" FOREIGN KEY ("ref_id") REFERENCES "repository_branch"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}

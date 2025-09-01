import { MigrationInterface, QueryRunner } from "typeorm";

export class FixUUIDs1700000002000 implements MigrationInterface {
  name = "FixUUIDs1700000002000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1) enable pgcrypto (gen_random_uuid) once per DB
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    // 2) ensure defaults on all uuid PKs we create ourselves
    await queryRunner.query(`ALTER TABLE languages   ALTER COLUMN id SET DEFAULT gen_random_uuid();`);
    await queryRunner.query(`ALTER TABLE text_keys   ALTER COLUMN id SET DEFAULT gen_random_uuid();`);
    await queryRunner.query(`ALTER TABLE translations ALTER COLUMN id SET DEFAULT gen_random_uuid();`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // revert defaults (keep extension to avoid breaking other objects)
    await queryRunner.query(`ALTER TABLE translations ALTER COLUMN id DROP DEFAULT;`);
    await queryRunner.query(`ALTER TABLE text_keys   ALTER COLUMN id DROP DEFAULT;`);
    await queryRunner.query(`ALTER TABLE languages   ALTER COLUMN id DROP DEFAULT;`);
  }
}

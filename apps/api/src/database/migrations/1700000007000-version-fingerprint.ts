import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from "typeorm";

export class VersionFingerprint1700000007000 implements MigrationInterface {
  name = "VersionFingerprint1700000007000";
  public async up(q: QueryRunner): Promise<void> {
    await q.addColumn(
      "translation_versions",
      new TableColumn({
        name: "fingerprint",
        type: "varchar",
        length: "64",
        isNullable: false,
        default: "''", // temp default to backfill then drop
      })
    );
    await q.createIndex(
      "translation_versions",
      new TableIndex({
        name: "UQ_trv_fingerprint",
        columnNames: ["fingerprint"],
        isUnique: true,
      })
    );
    // optional: drop default (we'll always provide a value from code)
    await q.query(`ALTER TABLE translation_versions ALTER COLUMN fingerprint DROP DEFAULT`);
  }
  public async down(q: QueryRunner): Promise<void> {
    await q.dropIndex("translation_versions", "UQ_trv_fingerprint");
    await q.dropColumn("translation_versions", "fingerprint");
  }
}

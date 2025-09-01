import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class InitTranslationVersions1700000004000 implements MigrationInterface {
  name = "InitTranslationVersions1700000004000";

  public async up(q: QueryRunner): Promise<void> {
    // Генерация uuid на стороне БД (безопасно повторно)
    await q.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    await q.createTable(
      new Table({
        name: "translation_versions",
        columns: [
          { name: "id", type: "uuid", isPrimary: true, isNullable: false, default: "gen_random_uuid()" },
          { name: "text_key_id", type: "uuid", isNullable: false },
          { name: "language_id", type: "uuid", isNullable: false },
          { name: "translationId", type: "uuid", isNullable: true },
          { name: "action", type: "varchar", length: "10", isNullable: false },
          { name: "oldValue", type: "text", isNullable: true },
          { name: "newValue", type: "text", isNullable: true },
          { name: "oldIsApproved", type: "boolean", isNullable: true },
          { name: "newIsApproved", type: "boolean", isNullable: true },
          { name: "actorUserId", type: "uuid", isNullable: true },
          { name: "reason", type: "varchar", length: "256", isNullable: true },
          { name: "created_at", type: "timestamptz", default: "CURRENT_TIMESTAMP" },
        ],
      }),
      true
    );

    await q.createForeignKey(
      "translation_versions",
      new TableForeignKey({
        columnNames: ["text_key_id"],
        referencedTableName: "text_keys",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      })
    );
    await q.createForeignKey(
      "translation_versions",
      new TableForeignKey({
        columnNames: ["language_id"],
        referencedTableName: "languages",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      })
    );

    await q.createIndex(
      "translation_versions",
      new TableIndex({
        name: "IDX_trv_key_lang_created",
        columnNames: ["text_key_id", "language_id", "created_at"],
      })
    );
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.dropIndex("translation_versions", "IDX_trv_key_lang_created");
    const fks = await q.getTable("translation_versions").then((t) => t?.foreignKeys ?? []);
    for (const fk of fks) await q.dropForeignKey("translation_versions", fk);
    await q.dropTable("translation_versions");
  }
}

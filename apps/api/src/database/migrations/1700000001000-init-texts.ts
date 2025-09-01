import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableUnique } from "typeorm";

export class InitTexts1700000001000 implements MigrationInterface {
  name = "InitTexts1700000001000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "text_keys",
        columns: [
          { name: "id", type: "uuid", isPrimary: true, isNullable: false },
          { name: "key", type: "varchar", length: "128", isNullable: false },
          { name: "description", type: "varchar", length: "512", isNullable: true },
          { name: "createdAt", type: "timestamp with time zone", default: "CURRENT_TIMESTAMP" },
          { name: "updatedAt", type: "timestamp with time zone", default: "CURRENT_TIMESTAMP" },
        ],
      }),
      true
    );

    await queryRunner.createUniqueConstraint(
      "text_keys",
      new TableUnique({
        name: "UQ_text_keys_key",
        columnNames: ["key"],
      })
    );

    await queryRunner.createTable(
      new Table({
        name: "translations",
        columns: [
          { name: "id", type: "uuid", isPrimary: true },
          { name: "text_key_id", type: "uuid", isNullable: false },
          { name: "language_id", type: "uuid", isNullable: false },
          { name: "value", type: "text", isNullable: false },
          { name: "isApproved", type: "boolean", default: true },
          { name: "createdAt", type: "timestamp with time zone", default: "CURRENT_TIMESTAMP" },
          { name: "updatedAt", type: "timestamp with time zone", default: "CURRENT_TIMESTAMP" },
        ],
      }),
      true
    );

    await queryRunner.createForeignKey(
      "translations",
      new TableForeignKey({
        columnNames: ["text_key_id"],
        referencedTableName: "text_keys",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      })
    );

    await queryRunner.createForeignKey(
      "translations",
      new TableForeignKey({
        columnNames: ["language_id"],
        referencedTableName: "languages",
        referencedColumnNames: ["id"],
        onDelete: "CASCADE",
      })
    );

    await queryRunner.createUniqueConstraint(
      "translations",
      new TableUnique({
        name: "UQ_translation_textkey_language",
        columnNames: ["text_key_id", "language_id"],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropUniqueConstraint("translations", "UQ_translation_textkey_language");
    const fks = await queryRunner.getTable("translations").then((t) => t?.foreignKeys ?? []);
    for (const fk of fks) await queryRunner.dropForeignKey("translations", fk);
    await queryRunner.dropTable("translations");

    await queryRunner.dropUniqueConstraint("text_keys", "UQ_text_keys_key");
    await queryRunner.dropTable("text_keys");
  }
}

import { MigrationInterface, QueryRunner, Table, TableUnique } from "typeorm";

export class InitLanguages1700000000000 implements MigrationInterface {
  name = "InitLanguages1700000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "languages",
        columns: [
          { name: "id", type: "uuid", isPrimary: true, isNullable: false, default: "gen_random_uuid()" },
          { name: "code", type: "varchar", length: "8", isNullable: false },
          { name: "name", type: "varchar", length: "64", isNullable: false },
          { name: "isDefault", type: "boolean", isNullable: false, default: false },
          { name: "isActive", type: "boolean", isNullable: false, default: true },
        ],
      }),
      true
    );

    await queryRunner.createUniqueConstraint(
      "languages",
      new TableUnique({
        name: "UQ_languages_code",
        columnNames: ["code"],
      })
    );

    // Опционально: seed дефолтного языка
    await queryRunner.query(`
      INSERT INTO languages (id, code, name, "isDefault", "isActive")
      VALUES (gen_random_uuid(), 'en', 'English', true, true)
      ON CONFLICT DO NOTHING;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropUniqueConstraint("languages", "UQ_languages_code");
    await queryRunner.dropTable("languages");
  }
}

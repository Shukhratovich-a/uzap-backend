import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class InitUsers1700000003000 implements MigrationInterface {
  name = "InitUsers1700000003000";
  async up(q: QueryRunner): Promise<void> {
    await q.createTable(
      new Table({
        name: "users",
        columns: [
          { name: "id", type: "uuid", isPrimary: true, isNullable: false, default: "gen_random_uuid()" },
          { name: "email", type: "varchar", length: "128", isNullable: false, isUnique: true },
          { name: "passwordHash", type: "varchar", length: "72", isNullable: false },
          { name: "roles", type: "text", isNullable: false, isArray: true, default: `'{}'` },
          { name: "isActive", type: "boolean", default: true },
          { name: "createdAt", type: "timestamptz", default: "CURRENT_TIMESTAMP" },
          { name: "updatedAt", type: "timestamptz", default: "CURRENT_TIMESTAMP" },
        ],
      })
    );
  }
  async down(q: QueryRunner): Promise<void> {
    await q.dropTable("users");
  }
}

import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class SoftDeleteColumns1700000006000 implements MigrationInterface {
  name = "SoftDeleteColumns1700000006000";
  public async up(q: QueryRunner): Promise<void> {
    await q.addColumn("text_keys", new TableColumn({ name: "deletedAt", type: "timestamptz", isNullable: true }));
    await q.addColumn("translations", new TableColumn({ name: "deletedAt", type: "timestamptz", isNullable: true }));
  }
  public async down(q: QueryRunner): Promise<void> {
    await q.dropColumn("translations", "deletedAt");
    await q.dropColumn("text_keys", "deletedAt");
  }
}

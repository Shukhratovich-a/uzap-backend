import { MigrationInterface, QueryRunner, TableForeignKey } from "typeorm";

export class AddFkActorUser1700000005000 implements MigrationInterface {
  name = "AddFkActorUser1700000005000";
  public async up(q: QueryRunner): Promise<void> {
    await q.createForeignKey(
      "translation_versions",
      new TableForeignKey({
        columnNames: ["actorUserId"],
        referencedTableName: "users",
        referencedColumnNames: ["id"],
        onDelete: "SET NULL",
      })
    );
  }
  public async down(q: QueryRunner): Promise<void> {
    const t = await q.getTable("translation_versions");
    const fk = t?.foreignKeys.find((f) => f.columnNames.includes("actorUserId"));
    if (fk) await q.dropForeignKey("translation_versions", fk);
  }
}

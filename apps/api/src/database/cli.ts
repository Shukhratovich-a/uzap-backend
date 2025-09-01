import { AppDataSource } from "./ormconfig";

const cmd = process.argv[2];

async function main() {
  await AppDataSource.initialize();
  if (cmd === "g") {
    const name = `auto-${Date.now()}`;
    await AppDataSource.runMigrations();
    console.log(`Generated placeholder run for ${name}`);
  } else if (cmd === "r") {
    await AppDataSource.runMigrations();
    console.log("Migrations run complete");
  } else if (cmd === "rv") {
    const migrations = await AppDataSource.showMigrations();
    console.log("Revert not implemented in this minimal CLI. Use TypeORM CLI if нужно.");
  }
  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { DataSource } from "typeorm";
import "dotenv/config";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.POSTGRES_HOST || "localhost",
  port: Number(process.env.POSTGRES_PORT || 5432),
  username: process.env.POSTGRES_USER || "appuser",
  password: process.env.POSTGRES_PASSWORD || "apppass",
  database: process.env.POSTGRES_DB || "appdb",
  entities: [__dirname + "/../**/*.entity.{ts,js}"],
  migrations: [__dirname + "/migrations/*.{ts,js}"],
  synchronize: false,
  logging: false,
});

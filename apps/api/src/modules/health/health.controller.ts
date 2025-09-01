import { Controller, Get } from "@nestjs/common";
import { DataSource } from "typeorm";
import { redisClientFactory } from "../../config/redis.client";
import { SkipThrottle } from "@nestjs/throttler";

@Controller("health")
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @SkipThrottle()
  @Get("live")
  live() {
    return { status: "ok" };
  }

  @SkipThrottle()
  @Get("ready")
  async ready() {
    try {
      await this.dataSource.query("SELECT 1");
    } catch {
      return { status: "error", checks: { db: "down", redis: "unknown" } };
    }

    const redis = redisClientFactory();
    try {
      await redis.connect();
      const pong = await redis.ping();
      await redis.quit();
      if (pong !== "PONG") throw new Error("No PONG");
    } catch {
      try {
        await redis.quit();
      } catch {}
      return { status: "error", checks: { db: "up", redis: "down" } };
    }

    return { status: "ok", checks: { db: "up", redis: "up" } };
  }
}

import Redis from "ioredis";

export class CacheService {
  constructor(
    private readonly redis: Redis,
    private readonly ttlSec: number = 600
  ) {}

  async getJSON<T>(key: string): Promise<T | null> {
    const v = await this.redis.get(key);
    return v ? (JSON.parse(v) as T) : null;
  }
  async setJSON(key: string, value: unknown, ttlSec = this.ttlSec): Promise<void> {
    await this.redis.set(key, JSON.stringify(value), "EX", ttlSec);
  }
  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }
  // Invalidate many keys by pattern (SCAN is better than KEYS in prod)
  async scanDel(pattern: string): Promise<number> {
    let cursor = "0";
    let total = 0;
    do {
      const [next, keys] = await this.redis.scan(cursor, "MATCH", pattern, "COUNT", 200);
      cursor = next;
      if (keys.length) {
        total += await this.redis.del(...keys);
      }
    } while (cursor !== "0");
    return total;
  }
}

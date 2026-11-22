import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Redis } from 'ioredis';

/**
 * Thin cache wrapper around Redis.
 *
 * Redis is OPTIONAL here: if it is unreachable every read is treated as a miss
 * and every write is dropped, so the service keeps working uncached. A cache
 * must never be able to take the service down, so no method here throws on a
 * connection error.
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private isAvailable = false;

  async onModuleInit() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://redis:6379';
      this.client = new Redis(redisUrl, {
        lazyConnect: true,
        // Fail commands fast while Redis is down instead of queueing them; the
        // caller treats a rejection as a cache miss.
        maxRetriesPerRequest: 1,
        // A refused connection fails immediately, but a Redis that accepted the
        // socket and then stopped answering (paused, swapping, a hung proxy)
        // would leave the GET pending forever, and session validation would
        // hang with it instead of falling back to the database.
        commandTimeout: 1000,
        connectTimeout: 2000,
        // Keep trying forever with a capped backoff. A cache must reconnect on
        // its own once Redis comes back; returning null here would make the
        // client give up for good after a brief outage.
        retryStrategy(times) {
          return Math.min(times * 100, 3000);
        },
      });

      this.client.on('ready', () => {
        this.isAvailable = true;
        this.logger.log('Redis connected (auth cache)');
      });

      this.client.on('close', () => {
        this.isAvailable = false;
      });

      this.client.on('error', (err) => {
        this.isAvailable = false;
        this.logger.warn(`Redis connection error: ${err.message}`);
      });

      await this.client.connect().catch((err) => {
        this.logger.warn(`Initial Redis connection failed: ${err.message}`);
      });
    } catch (err) {
      this.logger.warn(
        `Failed to initialize Redis client: ${(err as Error).message}`,
      );
    }
  }

  /** Whether the cache is currently connected. Read-only view for the
   *  readiness probe; callers still treat a miss as "no cache", never an error. */
  get available(): boolean {
    return this.isAvailable;
  }

  async get(key: string): Promise<string | null> {
    if (!this.isAvailable || !this.client) return null;
    try {
      return await this.client.get(key);
    } catch {
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds = 60): Promise<void> {
    if (!this.isAvailable || !this.client) return;
    try {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } catch {
      /* best-effort */
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isAvailable || !this.client) return;
    try {
      await this.client.del(key);
    } catch {
      /* best-effort */
    }
  }

  /** Remove every key under a prefix (e.g. `auth:profile:`). SCAN-based so it
   *  does not block Redis the way `KEYS` would. */
  async delByPrefix(prefix: string): Promise<void> {
    if (!this.isAvailable || !this.client) return;
    try {
      let cursor = '0';
      do {
        const [next, keys] = await this.client.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100,
        );
        cursor = next;
        if (keys.length > 0) await this.client.del(...keys);
      } while (cursor !== '0');
    } catch {
      /* best-effort */
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      // Corrupt/legacy value: drop it so the next read refills from the source.
      await this.del(key);
      return null;
    }
  }

  async setJson(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async onModuleDestroy() {
    if (!this.client) return;
    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    }
  }
}

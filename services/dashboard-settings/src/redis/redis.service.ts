import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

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
        maxRetriesPerRequest: 1,
        retryStrategy(times) {
          if (times > 3) return null;
          return Math.min(times * 100, 1000);
        },
      });

      this.client.on('connect', () => {
        this.isAvailable = true;
        this.logger.log(`Redis connected successfully to ${redisUrl}`);
      });

      this.client.on('ready', () => {
        this.isAvailable = true;
        this.logger.log('Redis client is ready to accept commands');
      });

      this.client.on('close', () => {
        this.isAvailable = false;
        this.logger.warn('Redis connection closed');
      });

      this.client.on('error', (err) => {
        this.isAvailable = false;
        this.logger.warn(`Redis connection error: ${err.message}`);
      });

      await this.client.connect().catch((err) => {
        this.logger.warn(`Initial Redis connection failed: ${err.message}`);
      });
    } catch (err) {
      this.logger.warn(`Failed to initialize Redis client: ${(err as Error).message}`);
    }
  }

  async get(key: string): Promise<string | null> {
    if (!this.isAvailable || !this.client) {
      this.logger.debug(`Redis unavailable, bypassing cache GET for "${key}"`);
      return null;
    }
    try {
      const value = await this.client.get(key);
      this.logger.log(`[Redis GET] key="${key}" -> ${value ? 'HIT' : 'MISS'}`);
      return value;
    } catch (err) {
      this.logger.warn(`[Redis GET ERROR] key="${key}": ${(err as Error).message}`);
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds = 60): Promise<void> {
    if (!this.isAvailable || !this.client) {
      this.logger.debug(`Redis unavailable, bypassing cache SET for "${key}"`);
      return;
    }
    try {
      await this.client.set(key, value, 'EX', ttlSeconds);
      this.logger.log(`[Redis SET] key="${key}" (TTL: ${ttlSeconds}s)`);
    } catch (err) {
      this.logger.warn(`[Redis SET ERROR] key="${key}": ${(err as Error).message}`);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isAvailable || !this.client) return;
    try {
      await this.client.del(key);
      this.logger.log(`[Redis DEL] key="${key}"`);
    } catch (err) {
      this.logger.warn(`[Redis DEL ERROR] key="${key}": ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
    }
  }
}


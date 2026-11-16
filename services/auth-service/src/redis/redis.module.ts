import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service.js';

/**
 * Global cache client. Auth-only: the dashboard-settings service has its own
 * copy (same shape). Kept @Global so any provider can inject RedisService
 * without importing this module.
 */
@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}

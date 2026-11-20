import { Module } from '@nestjs/common';
import { SeedClient } from './seed-client.service.js';
import { SeedEventsService } from './seed-events.service.js';
import { SeedWorker } from './seed-worker.service.js';

/**
 * User-seeding fan-out: the outbox writer (used by AuthService inside its
 * transactions) and the worker that drains it. PrismaModule is @Global, so
 * PrismaService is available without importing it here.
 */
@Module({
  providers: [SeedClient, SeedEventsService, SeedWorker],
  exports: [SeedEventsService, SeedClient],
})
export class SeedingModule {}

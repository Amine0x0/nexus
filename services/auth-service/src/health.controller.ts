import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from './prisma/prisma.service.js';
import { RedisService } from './redis/redis.service.js';
import { SeedClient } from './seeding/seed-client.service.js';
import { SeedEventsService } from './seeding/seed-events.service.js';


@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly seedClient: SeedClient,
    private readonly seedEvents: SeedEventsService,
  ) {}

  @Get()
  health() {
    return {
      status: 'ok',
      service: 'auth',
      uptimeSeconds: Math.round(process.uptime()),
      time: new Date().toISOString(),
    };
  }

  @Get('ready')
  async ready(@Res({ passthrough: true }) res: Response) {
    const db = await this.prisma.ping();
    // Redis is a cache only, so an outage there is reported but never fails
    // readiness: every read falls through to the database and the service still
    // answers correctly, just slower.
    const cache = this.redis.available ? 'up' : 'down';

    res.status(db ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    if (!db) res.setHeader('Retry-After', '5');

    return {
      status: db ? 'ready' : 'unavailable',
      service: 'auth',
      dependencies: { database: db ? 'up' : 'down', cache },
      time: new Date().toISOString(),
    };
  }


  @Get('components')
  async components() {
    const [db, seeder, pending] = await Promise.all([
      this.prisma.ping(),
      this.seedClient.ping(),
      this.seedEvents.pendingCount(),
    ]);

    const database = db ? 'up' : 'down';

    return {
      status: database === 'up' && seeder !== 'down' ? 'ok' : 'degraded',
      service: 'auth',
      components: {
        auth: 'up',
        database,
        cache: this.redis.available ? 'up' : 'down',
        seeder,
      },
      seed: { pending },
      time: new Date().toISOString(),
    };
  }
}

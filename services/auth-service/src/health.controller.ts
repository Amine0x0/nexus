import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from './prisma/prisma.service.js';
import { RedisService } from './redis/redis.service.js';

/**
 * Two probes with different jobs, deliberately kept apart.
 *
 * `/api/health` is LIVENESS: the process is up and the event loop turns. It
 * touches no dependency, so the Docker healthcheck can keep using it. Pointing
 * that check at readiness would turn a Postgres blip into a restart loop of
 * this container, and restarting the service does not bring Postgres back.
 *
 * `/api/health/ready` is READINESS: can this instance serve traffic that needs
 * the database. It answers 503 so the gateway, a retry layer, or a human can
 * tell "dependency down" apart from "service broken".
 */
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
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
}

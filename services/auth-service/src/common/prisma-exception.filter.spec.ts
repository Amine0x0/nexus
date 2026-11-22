import { Controller, Get, Module } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PrismaExceptionFilter,
  DB_UNAVAILABLE,
} from './prisma-exception.filter.js';

/**
 * A database outage must reach the client as 503 with a machine-readable code,
 * never as 500. The SPA gates the whole app on that code, and a 500 would both
 * look like a bug and skip the "wait for the database" path entirely.
 */
@Controller('demo')
class DemoController {
  @Get('db-down')
  dbDown(): never {
    const error = new Error(
      'Database error. Code: `08P01`. Message: `server login has been failing, try again later (server_login_retry)`',
    ) as Error & { code: string };
    error.code = '08P01';
    throw error;
  }

  @Get('pool-timeout')
  poolTimeout(): never {
    // node-postgres surfaces `query_timeout` as a bare Error.
    throw new Error('Query read timeout');
  }

  @Get('dns-failure')
  dnsFailure(): never {
    // The real shape from a `docker compose stop pgbouncer`: Docker's embedded
    // DNS drops the stopped container's name, so Prisma keeps its own error
    // class but reports a getaddrinfo failure with no Prisma code at all.
    const error = new Error(
      '\nInvalid `prisma.user.findUnique()` invocation:\n\n\ngetaddrinfo EAI_AGAIN pgbouncer',
    ) as Error & { code?: string };
    error.name = 'PrismaClientKnownRequestError';
    throw error;
  }

  @Get('boom')
  boom(): never {
    throw new Error('a genuine bug');
  }
}

describe('PrismaExceptionFilter', () => {
  let app: INestApplication;

  async function build() {
    @Module({ controllers: [DemoController] })
    class DemoModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [DemoModule],
    }).compile();

    app = moduleRef.createNestApplication({ logger: false });
    app.useGlobalFilters(
      new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
    );
    await app.init();
  }

  afterEach(async () => {
    await app?.close();
  });

  it('answers 503 with the DB_UNAVAILABLE code for a pooler outage', async () => {
    await build();
    const response = await request(app.getHttpServer())
      .get('/demo/db-down')
      .expect(503);

    expect(response.body.code).toBe(DB_UNAVAILABLE);
    expect(response.body.message).toMatch(/temporarily unavailable/i);
  });

  it('answers 503 for a bare query timeout', async () => {
    await build();
    const response = await request(app.getHttpServer())
      .get('/demo/pool-timeout')
      .expect(503);

    expect(response.body.code).toBe(DB_UNAVAILABLE);
  });

  it('answers 503 when the database hostname stops resolving', async () => {
    await build();
    const response = await request(app.getHttpServer())
      .get('/demo/dns-failure')
      .expect(503);

    // Regression: `docker compose stop pgbouncer` removes the name from
    // Docker's DNS, so Prisma reports `getaddrinfo EAI_AGAIN` with no Prisma
    // code. This used to fall through to the default handler and answer 500,
    // which is what the browser showed on sign-in and sign-up.
    expect(response.body.code).toBe(DB_UNAVAILABLE);
  });

  it('still answers 500 for an ordinary bug, so outages stay distinguishable', async () => {
    await build();
    const response = await request(app.getHttpServer())
      .get('/demo/boom')
      .expect(500);

    // No code: the client must not treat an unknown failure as an outage.
    expect(response.body.code).toBeUndefined();
  });
});

import { Controller, Get, Module, Post, Body } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { AppLogger } from './app-logger.js';
import type { LogLevel, LoggingOptions } from './logging.options.js';
import { LOGGING_OPTIONS } from './logging.options.js';
import { RequestLoggingInterceptor } from './request-logging.interceptor.js';
import { requestContextMiddleware } from './request-context.middleware.js';

@Controller('demo')
class DemoController {
  @Get('ok')
  ok() {
    return { ok: true };
  }

  @Get('boom')
  boom(): never {
    throw new Error('exploded');
  }

  // A bare P1001 carries `.code` and no `.status`, which is exactly the shape
  // that made the interceptor fabricate a 500 during an outage.
  @Get('db-down')
  dbDown(): never {
    const error = new Error(
      "Invalid `prisma.session.findUnique()` invocation: Can't reach database server",
    ) as Error & { code: string };
    error.code = 'P1001';
    throw error;
  }

  @Post('signin')
  signin(@Body() body: Record<string, unknown>) {
    return { seen: Object.keys(body) };
  }
}

const baseOptions: LoggingOptions = {
  level: 'debug',
  format: 'json',
  serviceName: 'auth-service',
  logBody: false,
  logQuery: true,
  skipPaths: ['/api/health'],
};

describe('RequestLoggingInterceptor (through a real Nest pipeline)', () => {
  let app: INestApplication;
  let lines: Array<{ line: string; level: LogLevel }>;

  async function build(options: Partial<LoggingOptions> = {}) {
    lines = [];
    const merged = { ...baseOptions, ...options };

    @Module({
      controllers: [DemoController],
      providers: [
        { provide: LOGGING_OPTIONS, useValue: merged },
        {
          provide: AppLogger,
          useFactory: () =>
            new AppLogger({
              options: merged,
              write: (line, level) => lines.push({ line, level }),
              color: false,
            }),
        },
        { provide: APP_INTERCEPTOR, useClass: RequestLoggingInterceptor },
      ],
    })
    class DemoModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [DemoModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useLogger(app.get(AppLogger));
    app.use(requestContextMiddleware);
    app.setGlobalPrefix('api');
    await app.init();

    // Nest logs every mapped route through this same logger during init; the
    // assertions below are about request lines only.
    lines.length = 0;
  }

  const parsed = () => lines.map((entry) => JSON.parse(entry.line));

  afterEach(async () => {
    await app?.close();
  });

  it('logs the request and the response with a matching request id', async () => {
    await build();
    await request(app.getHttpServer()).get('/api/demo/ok').expect(200);

    const records = parsed();
    expect(records).toHaveLength(2);
    expect(records[0].message).toBe('GET /api/demo/ok');
    expect(records[1].status).toBe(200);
    expect(typeof records[1].ms).toBe('number');
    expect(records[0].reqId).toBe(records[1].reqId);
  });

  it('echoes the request id back and reuses a well-formed inbound one', async () => {
    await build();
    const response = await request(app.getHttpServer())
      .get('/api/demo/ok')
      .set('x-request-id', 'gateway-abc-123')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('gateway-abc-123');
    expect(parsed()[0].reqId).toBe('gateway-abc-123');
  });

  it('replaces an inbound id that could forge log lines', async () => {
    await build();
    const response = await request(app.getHttpServer())
      .get('/api/demo/ok')
      .set('x-request-id', 'evil id with spaces')
      .expect(200);

    const issued = response.headers['x-request-id'] as string;
    expect(issued).not.toBe('evil id with spaces');
    expect(issued).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('redacts a sensitive query parameter in both the URL and the params', async () => {
    await build();
    await request(app.getHttpServer())
      .get('/api/demo/ok?token=secret-value&format=json')
      .expect(200);

    const raw = lines.map((entry) => entry.line).join('\n');
    expect(raw).not.toContain('secret-value');
    // The marker stays readable rather than becoming %5Bredacted%5D.
    expect(parsed()[0].message).toBe(
      'GET /api/demo/ok?token=[redacted]&format=json',
    );
  });

  it('never writes a password into the log', async () => {
    await build({ logBody: true });
    await request(app.getHttpServer())
      .post('/api/demo/signin')
      .send({ email: 'user@example.com', password: 'hunter2' })
      .expect(201);

    const raw = lines.map((entry) => entry.line).join('\n');
    expect(raw).not.toContain('hunter2');
    expect(raw).toContain('[redacted]');
    expect(raw).toContain('user@example.com');
  });

  it('omits the body entirely when body logging is off (the default)', async () => {
    await build({ logBody: false });
    await request(app.getHttpServer())
      .post('/api/demo/signin')
      .send({ email: 'user@example.com', password: 'hunter2' })
      .expect(201);

    const raw = lines.map((entry) => entry.line).join('\n');
    expect(raw).not.toContain('user@example.com');
  });

  it('logs a 5xx at error level with the stack, and still rethrows', async () => {
    await build();
    await request(app.getHttpServer()).get('/api/demo/boom').expect(500);

    const errorLine = lines.find((entry) => entry.level === 'error');
    expect(errorLine).toBeDefined();
    const record = JSON.parse(errorLine!.line) as Record<string, unknown>;
    expect(record['status']).toBe(500);
    expect(record['error']).toBe('exploded');
    expect(String(record['stack'])).toContain('exploded');
  });

  it('logs a dependency outage as one 503 warn line and no stack', async () => {
    await build();
    // The filter is not registered in this harness, so the raw error becomes a
    // 500 at the HTTP layer and Nest's default handler logs it. Scope the
    // assertions to this interceptor's own request lines.
    await request(app.getHttpServer()).get('/api/demo/db-down');

    const ours = parsed().filter(
      (record) => record['message'] === 'GET /api/demo/db-down',
    );
    expect(ours).toHaveLength(2); // inbound + outcome

    const outcome = ours[1] as Record<string, unknown>;
    expect(outcome['status']).toBe(503);
    expect(outcome['stack']).toBeUndefined();

    const outcomeLine = lines.find((entry) =>
      entry.line.includes('"status":503'),
    );
    expect(outcomeLine?.level).toBe('warn');
  });

  it('skips the health path so the Docker probe does not flood the log', async () => {
    await build({ skipPaths: ['/api/demo/ok'] });
    await request(app.getHttpServer()).get('/api/demo/ok').expect(200);
    expect(lines).toHaveLength(0);
  });
});

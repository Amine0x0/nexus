import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';
import { AppLogger } from './logging/app-logger.js';
import { requestContextMiddleware } from './logging/request-context.middleware.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    // Buffer startup logs until the AppLogger is installed below, so the first
    // lines are already in the right format instead of Nest's default.
    bufferLogs: true,
  });

  const logger = app.get(AppLogger);
  app.useLogger(logger);

  const config = app.get(ConfigService);

  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

  // Before the router, so the request id exists for the guards and for any
  // request rejected by the rate limiter.
  app.use(requestContextMiddleware);

  app.enableCors({
    origin: new URL(config.getOrThrow<string>('FRONTEND_REDIRECT_URL')).origin,
    credentials: true,
  });

  app.use(cookieParser());
  app.useGlobalFilters(
    new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
  );
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // app.setGlobalPrefix('api', {
  //   exclude: [{ path: 'internal/(.*)', method: RequestMethod.ALL }],
  // });
  app.setGlobalPrefix('api');

  app.enableShutdownHooks();

  const port = Number(config.get<string>('AUTH_PORT') ?? 3333);
  await app.listen(port, '0.0.0.0');
  logger.log(
    `Auth service listening on http://0.0.0.0:${port} (prefix: /api)`,
    {
      port,
      env: process.env.NODE_ENV ?? 'development',
    },
  );
}

void bootstrap().catch((error: unknown) => {
  // The logger may not exist yet if the failure was during module init, so this
  // deliberately writes to stderr directly rather than through AppLogger.
  process.stderr.write(
    `Fatal error during bootstrap: ${
      error instanceof Error ? (error.stack ?? error.message) : String(error)
    }\n`,
  );
  process.exit(1);
});

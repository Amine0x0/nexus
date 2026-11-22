import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppLogger } from './app-logger.js';
import { LOGGING_OPTIONS, readLoggingOptions } from './logging.options.js';
import { RequestLoggingInterceptor } from './request-logging.interceptor.js';

/**
 * Global so every feature module can inject `AppLogger` without importing
 * this module explicitly, and so the request interceptor covers all routes.
 */
@Global()
@Module({
  providers: [
    {
      provide: LOGGING_OPTIONS,
      useFactory: () => readLoggingOptions(),
    },
    {
      provide: AppLogger,
      useFactory: (options: ReturnType<typeof readLoggingOptions>) =>
        new AppLogger({ options }),
      inject: [LOGGING_OPTIONS],
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggingInterceptor,
    },
  ],
  exports: [AppLogger, LOGGING_OPTIONS],
})
export class LoggingModule {}

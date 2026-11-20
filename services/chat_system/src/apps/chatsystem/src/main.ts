import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { RequestLoggingInterceptor } from './request-logging.interceptor';
import {PrismaExceptionFilter} from './prisma-exception.filter'
import {MulterExceptionFilter} from './multer-exception.filter'
async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    routeConflictPolicy: { duplicate: 'error', shadow: 'warn' }},
);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new PrismaExceptionFilter());
  app.useGlobalFilters(new MulterExceptionFilter());
  app.enableCors({ origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5180' });
  await app.listen(process.env.CHAT_PORT ?? process.env.PORT ?? 3000);
}
void bootstrap();

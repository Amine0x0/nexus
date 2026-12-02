import 'dotenv/config';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { RequestLoggingInterceptor } from './request-logging.interceptor';
import { PrismaExceptionFilter } from './prisma-exception.filter';
import { MulterExceptionFilter } from './multer-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    routeConflictPolicy: { duplicate: 'error', shadow: 'warn' },
  });
  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(
    new PrismaExceptionFilter(httpAdapter),
    new MulterExceptionFilter(),
  );

  if (!process.env.FRONTEND_ORIGIN?.trim())
      return ;
  app.enableCors({ origin: process.env.FRONTEND_ORIGIN});
  await app.listen(process.env.CHAT_PORT ?? process.env.PORT ?? 3000);
}
void bootstrap();

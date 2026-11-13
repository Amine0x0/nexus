import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { ChatService } from './chat.service';
import { KafkaService } from './kafka.service';
import { PrismaService } from './prisma.service';
import { UserCheckService } from './auth-check.service';
import { RequestLoggingInterceptor } from './request-logging.interceptor';
import { PresenceReader } from './presence-reader.service';
import { SocialService } from './social.service';

@Module({
  imports: [],
  controllers: [AppController],
  providers: [
    ChatService,
    KafkaService,
    PrismaService,
    UserCheckService,
    PresenceReader,
    SocialService,
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggingInterceptor,
    },
  ],
})
export class AppModule {}
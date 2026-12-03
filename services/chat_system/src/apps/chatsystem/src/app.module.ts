import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ChatService } from './chat.service';
import { KafkaService } from './kafka.service';
import { PrismaService } from './prisma.service';
import { UserCheckService } from './auth-check.service';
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
  ],
})
export class AppModule {}
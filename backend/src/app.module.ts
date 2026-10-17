import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AiCopilotModule } from './aicopilot/aicopilot.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [PrismaModule, AiCopilotModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

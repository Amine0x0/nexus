import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AiCopilotController } from './aicopilot.controller.js';
import { AiConversationsService } from './ai-conversations.service.js';
import { AiUsageService } from './ai-usage.service.js';
import { AiCopilotService } from './aicopilot.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [AiCopilotController],
  providers: [AiCopilotService, AiConversationsService, AiUsageService],
  exports: [AiCopilotService, AiUsageService],
})
export class AiCopilotModule {}
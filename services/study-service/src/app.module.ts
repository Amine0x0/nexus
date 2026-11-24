import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AiCopilotModule } from './aicopilot/aicopilot.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { NotesModule } from './notes/notes.module.js';
import { RoadmapsModule } from './roadmaps/roadmaps.module.js';
import { PrismaExceptionFilter } from './prisma-exception/prisma-exception.filter.js';

@Module({
  imports: [PrismaModule, AiCopilotModule, NotesModule, RoadmapsModule],
  controllers: [],
  providers: [
    {
      provide: APP_FILTER,
      useClass: PrismaExceptionFilter,
    },
  ],
})
export class AppModule {}
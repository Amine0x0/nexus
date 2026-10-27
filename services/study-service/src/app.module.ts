import { Module } from '@nestjs/common';
import { AiCopilotModule } from './aicopilot/aicopilot.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { NotesModule } from './notes/notes.module.js';

@Module({
  imports: [PrismaModule, AiCopilotModule, NotesModule],
  controllers: [],
  providers: [],
})
export class AppModule {}

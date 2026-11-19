import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  pipeUIMessageStreamToResponse,
  toUIMessageStream,
  UIMessage,
} from 'ai';
import {
  AiCopilotDto,
  AppendConversationMessagesDto,
} from '../dto/notes.dto.js';
import { AiConversationsService } from './ai-conversations.service.js';
import { AiUsageService } from './ai-usage.service.js';
import { AiCopilotService } from './aicopilot.service.js';

@Controller('aicopilot')
export class AiCopilotController {
  constructor(
    private readonly aiCopilotService: AiCopilotService,
    private readonly aiConversationsService: AiConversationsService,
    private readonly aiUsageService: AiUsageService,
  ) {}

  @Get('usage')
  async getDailyUsage(@Headers('x-user-tag') userTagId?: string) {
    return this.aiUsageService.getDailyUsage(this.requireUserTag(userTagId));
  }

  @Get('conversations')
  async findConversations(@Headers('x-user-tag') userTagId?: string) {
    return this.aiConversationsService.findConversations(this.requireUserTag(userTagId));
  }

  @Post('conversations')
  async createConversation(@Headers('x-user-tag') userTagId?: string) {
    return this.aiConversationsService.createConversation(this.requireUserTag(userTagId));
  }

  @Get('conversations/:id')
  async findConversation(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.aiConversationsService.findConversation(
      id,
      this.requireUserTag(userTagId),
    );
  }

  @Post('conversations/:id/messages')
  async appendMessages(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
    @Body() body: AppendConversationMessagesDto,
  ) {
    return this.aiConversationsService.appendMessages(
      id,
      this.requireUserTag(userTagId),
      body.messages,
    );
  }

  @Post()
  async handleRequest(
    @Body() body: AiCopilotDto,
    @Headers('x-user-tag') userTagId: string | undefined,
    @Res() res: Response,
  ) {
    const userTag = this.requireUserTag(userTagId);
    const messages: UIMessage[] = body.messages ?? [
      {
        id: crypto.randomUUID(),
        role: 'user',
        parts: [{ type: 'text', text: body.prompt ?? '' }],
      },
    ];

    await this.aiUsageService.consumeChatMessage(userTag);

    let result: Awaited<ReturnType<AiCopilotService['streamResponse']>>;
    try {
      result = await this.aiCopilotService.streamResponse(
        messages,
        body.noteContent,
        body.contextNotes,
      );
    } catch (error) {
      void this.aiUsageService.refundChatMessage(userTag);
      throw error;
    }

    await pipeUIMessageStreamToResponse({
      response: res,
      stream: toUIMessageStream({
        stream: result.stream,
        onError: (error) => {
          void this.aiUsageService.refundChatMessage(userTag);
          return this.aiCopilotService.reportStreamError(error);
        },
      }),
    });
  }

  private requireUserTag(userTagId?: string): string {
    const tag = userTagId?.trim();
    if (!tag) throw new UnauthorizedException('x-user-tag header is required');
    return tag;
  }
}
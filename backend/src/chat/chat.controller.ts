import { Controller, Post, Body, Res } from '@nestjs/common';
import type { Response } from 'express';
import { pipeUIMessageStreamToResponse, toUIMessageStream, UIMessage } from 'ai';
import { ChatService } from './chat.service.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async handleChat(
    @Body() body: { prompt?: string; messages?: UIMessage[] } = {},
    @Res() res: Response,
  ) {
    const messages: UIMessage[] = body.messages ?? [
      {
        id: crypto.randomUUID(),
        role: 'user',
        parts: [{ type: 'text', text: body.prompt ?? '' }],
      },
    ];

    const result = await this.chatService.streamChatResponse(messages);

    pipeUIMessageStreamToResponse({
      response: res,
      stream: toUIMessageStream({ stream: result.stream }),
    });
  }
}
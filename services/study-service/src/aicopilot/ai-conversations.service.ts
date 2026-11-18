import { Injectable, NotFoundException } from '@nestjs/common';
import type { ConversationMessageDto } from '../dto/notes.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

const NEW_CONVERSATION_TITLE = 'New conversation';

@Injectable()
export class AiConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findConversations(userTagId: string) {
    await this.requireUser(userTagId);
    return this.prisma.aiConversation.findMany({
      where: { userId: userTagId },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createConversation(userTagId: string) {
    await this.requireUser(userTagId);
    return this.prisma.aiConversation.create({
      data: { userId: userTagId, title: NEW_CONVERSATION_TITLE },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
  }

  async findConversation(id: string, userTagId: string) {
    await this.requireUser(userTagId);
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { id, userId: userTagId },
      include: {
        messages: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          select: { id: true, sender: true, content: true, createdAt: true },
        },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async appendMessages(
    id: string,
    userTagId: string,
    messages: ConversationMessageDto[],
  ) {
    await this.requireUser(userTagId);
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { id, userId: userTagId },
      select: {
        id: true,
        title: true,
        _count: { select: { messages: true } },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');

    await this.prisma.aiConversationMessage.createMany({
      data: messages.map((message) => ({
        id: message.id,
        conversationId: id,
        sender: message.sender,
        content: message.content,
      })),
      skipDuplicates: true,
    });

    const firstUserMessage = messages.find((message) => message.sender === 'user');
    const firstMessageText = firstUserMessage?.content.trim();
    const title =
      conversation._count.messages === 0 && firstMessageText
        ? firstMessageText.slice(0, 60)
        : conversation.title;

    await this.prisma.aiConversation.update({
      where: { id: conversation.id },
      data: { title },
    });

    return this.findConversation(id, userTagId);
  }

  private async requireUser(userTagId: string) {
    const user = await this.prisma.user.findUnique({
      where: { userTagId },
      select: { userTagId: true },
    });
    if (!user) throw new NotFoundException('User not found');
  }
}

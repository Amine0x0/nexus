import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiConversationsService } from './ai-conversations.service.js';

describe('AiConversationsService', () => {
  let service: AiConversationsService;
  const prisma = {
    user: { findUnique: vi.fn() },
    aiConversation: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    aiConversationMessage: {
      createMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue({ userTagId: 'user-a' });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiConversationsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get<AiConversationsService>(AiConversationsService);
  });

  it('creates a new conversation for the authenticated user', async () => {
    const created = { id: 'conversation-id', title: 'New conversation' };
    prisma.aiConversation.create.mockResolvedValue(created);

    await expect(service.createConversation('user-a')).resolves.toEqual(created);
    expect(prisma.aiConversation.create).toHaveBeenCalledWith({
      data: { userId: 'user-a', title: 'New conversation' },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
  });

  it('does not expose a conversation owned by a different user', async () => {
    prisma.aiConversation.findFirst.mockResolvedValue(null);

    await expect(service.findConversation('conversation-id', 'user-b')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.aiConversation.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'conversation-id', userId: 'user-b' } }),
    );
  });

  it('saves messages and titles a new conversation from the first user prompt', async () => {
    const conversation = {
      id: 'conversation-id',
      title: 'New conversation',
      _count: { messages: 0 },
    };
    prisma.aiConversation.findFirst
      .mockResolvedValueOnce(conversation)
      .mockResolvedValueOnce({ ...conversation, messages: [] });

    await service.appendMessages('conversation-id', 'user-a', [{
      id: 'message-id',
      sender: 'user',
      content: 'Explain eigenvectors',
    }]);

    expect(prisma.aiConversationMessage.createMany).toHaveBeenCalledWith({
      data: [{
        id: 'message-id',
        conversationId: 'conversation-id',
        sender: 'user',
        content: 'Explain eigenvectors',
      }],
      skipDuplicates: true,
    });
    expect(prisma.aiConversation.update).toHaveBeenCalledWith({
      where: { id: 'conversation-id' },
      data: { title: 'Explain eigenvectors' },
    });
  });
});

import { HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiUsageService } from './ai-usage.service.js';

describe('AiUsageService', () => {
  let service: AiUsageService;
  const prisma = {
    user: { findUnique: vi.fn() },
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    prisma.user.findUnique.mockResolvedValue({ userTagId: 'user-a' });
    const module: TestingModule = await Test.createTestingModule({
      providers: [AiUsageService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<AiUsageService>(AiUsageService);
  });

  it('atomically increments chat usage and reports remaining messages', async () => {
    prisma.$queryRaw.mockResolvedValue([{ chatMessages: 1, roadmapGenerations: 0 }]);

    await expect(service.consumeChatMessage('user-a')).resolves.toMatchObject({
      chatMessages: { used: 1, limit: 50, remaining: 49 },
      roadmapGenerations: { used: 0, limit: 10, remaining: 10 },
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userTagId: 'user-a' } }),
    );
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
  });

  it('rejects roadmap generations after the daily cap without incrementing usage', async () => {
    prisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ chatMessages: 7, roadmapGenerations: 10 }]);

    const error = await service.consumeRoadmapGeneration('user-a').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HttpException);
    if (!(error instanceof HttpException)) throw error;
    expect(error.getStatus()).toBe(429);
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it('rejects chat messages at the separate daily cap', async () => {
    prisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ chatMessages: 50, roadmapGenerations: 3 }]);

    const error = await service.consumeChatMessage('user-a').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HttpException);
    if (!(error instanceof HttpException)) throw error;
    expect(error.getStatus()).toBe(429);
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(2);
  });
});

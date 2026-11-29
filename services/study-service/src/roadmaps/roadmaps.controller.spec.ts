import { BadGatewayException, HttpException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiCopilotService } from '../aicopilot/aicopilot.service.js';
import { AiUsageService } from '../aicopilot/ai-usage.service.js';
import { RoadmapsService } from './roadmaps.service.js';
import { RoadmapsController } from './roadmaps.controller.js';

describe('RoadmapsController', () => {
  let controller: RoadmapsController;
  const roadmapsService = {
    requireUser: vi.fn(),
    createRoadmap: vi.fn(),
  };
  const aiCopilotService = {
    generateRoadmap: vi.fn(),
  };
  const aiUsageService = {
    consumeRoadmapGeneration: vi.fn(),
    refundRoadmapGeneration: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    roadmapsService.requireUser.mockResolvedValue({});
    aiUsageService.consumeRoadmapGeneration.mockResolvedValue({});
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoadmapsController],
      providers: [
        { provide: RoadmapsService, useValue: roadmapsService },
        { provide: AiCopilotService, useValue: aiCopilotService },
        { provide: AiUsageService, useValue: aiUsageService },
      ],
    }).compile();
    controller = module.get<RoadmapsController>(RoadmapsController);
  });

  it('propagates the AI provider HTTP error and refunds the generation', async () => {
    aiCopilotService.generateRoadmap.mockRejectedValue(
      new BadGatewayException('AI service is temporarily unavailable. Please try again later.'),
    );

    await expect(
      controller.createRoadmap('user-a', { goal: 'Learn algebra', notes: [] }),
    ).rejects.toMatchObject({ status: 502 });
    expect(roadmapsService.createRoadmap).not.toHaveBeenCalled();
    expect(aiUsageService.refundRoadmapGeneration).toHaveBeenCalledWith('user-a');
  });

  it('propagates quota errors with their HTTP status', async () => {
    aiUsageService.consumeRoadmapGeneration.mockRejectedValue(
      new HttpException('Daily limit reached', 429),
    );

    await expect(
      controller.createRoadmap('user-a', { goal: 'Learn algebra', notes: [] }),
    ).rejects.toMatchObject({ status: 429 });
  });
});

import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoadmapsService } from './roadmaps.service.js';

describe('RoadmapsService', () => {
  let service: RoadmapsService;
  const prisma = {
    roadmap: {
      deleteMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [RoadmapsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<RoadmapsService>(RoadmapsService);
  });

  it('scopes roadmap deletion to the user and returns not found for a missing roadmap', async () => {
    prisma.roadmap.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.deleteRoadmap('roadmap-id', 'user-a')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.roadmap.deleteMany).toHaveBeenCalledWith({
      where: { id: 'roadmap-id', userId: 'user-a' },
    });
  });
});

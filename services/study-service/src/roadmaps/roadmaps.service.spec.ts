import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoadmapsService } from './roadmaps.service.js';

describe('RoadmapsService', () => {
  let service: RoadmapsService;
  const prisma = {
    roadmap: {
      create: vi.fn(),
      deleteMany: vi.fn(),
      updateMany: vi.fn(),
      findFirst: vi.fn(),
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

  it('creates a custom roadmap with its supplied content', async () => {
    const body = {
      title: 'My roadmap',
      goal: '',
      overview: '',
      estimatedDuration: '',
      steps: [],
    };
    const row = { id: 'roadmap-id', ...body, userId: 'user-a' };
    prisma.roadmap.create.mockResolvedValue(row);

    await expect(service.createCustomRoadmap('user-a', body)).resolves.toMatchObject(body);
    expect(prisma.roadmap.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-a',
        goal: '',
        title: 'My roadmap',
        overview: '',
        estimatedDuration: '',
        steps: [],
      },
    });
  });

  it('updates only the roadmap owned by the user', async () => {
    const body = {
      title: 'Updated roadmap',
      goal: 'Learn algebra',
      overview: 'Start here',
      estimatedDuration: '2 weeks',
      steps: [],
    };
    prisma.roadmap.updateMany.mockResolvedValue({ count: 1 });
    prisma.roadmap.findFirst.mockResolvedValue({ id: 'roadmap-id', userId: 'user-a', ...body });

    await expect(service.updateRoadmap('roadmap-id', 'user-a', body)).resolves.toMatchObject(body);
    expect(prisma.roadmap.updateMany).toHaveBeenCalledWith({
      where: { id: 'roadmap-id', userId: 'user-a' },
      data: { ...body, steps: [] },
    });
  });

  it('returns not found when updating a roadmap owned by another user', async () => {
    prisma.roadmap.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateRoadmap('roadmap-id', 'user-a', {
        title: 'Updated',
        goal: '',
        overview: '',
        estimatedDuration: '',
        steps: [],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.roadmap.findFirst).not.toHaveBeenCalled();
  });
});

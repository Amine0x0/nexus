import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { StudyRoadmap } from '../aicopilot/aicopilot.service.js';
import type { RoadmapContentDto } from '../dto/roadmaps.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RoadmapsService {
  constructor(private readonly prisma: PrismaService) {}

  async requireUser(userTagId: string) {
    const user = await this.prisma.user.findUnique({
      where: { userTagId },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findRoadmaps(userTagId: string) {
    return this.prisma.roadmap.findMany({
      where: { userId: userTagId },
      select: {
        id: true,
        title: true,
        goal: true,
        estimatedDuration: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findRoadmap(id: string, userTagId: string) {
    const roadmap = await this.prisma.roadmap.findFirst({
      where: { id, userId: userTagId },
    });
    if (!roadmap) throw new NotFoundException('Roadmap not found');
    return this.withSteps(roadmap);
  }

  async createRoadmap(userTagId: string, goal: string, roadmap: StudyRoadmap) {
    const row = await this.prisma.roadmap.create({
      data: {
        userId: userTagId,
        goal,
        title: roadmap.title,
        overview: roadmap.overview,
        estimatedDuration: roadmap.estimatedDuration,
        steps: roadmap.steps.map((step) => ({
          title: step.title,
          objective: step.objective,
          estimatedDuration: step.estimatedDuration,
          tasks: [...step.tasks],
        })) as Prisma.InputJsonValue,
      },
    });
    return this.withSteps(row);
  }

  async createCustomRoadmap(userTagId: string, roadmap: RoadmapContentDto) {
    return this.createRoadmap(userTagId, roadmap.goal, roadmap);
  }

  async updateRoadmap(id: string, userTagId: string, roadmap: RoadmapContentDto) {
    const { count } = await this.prisma.roadmap.updateMany({
      where: { id, userId: userTagId },
      data: {
        goal: roadmap.goal,
        title: roadmap.title,
        overview: roadmap.overview,
        estimatedDuration: roadmap.estimatedDuration,
        steps: roadmap.steps.map((step) => ({
          title: step.title,
          objective: step.objective,
          estimatedDuration: step.estimatedDuration,
          tasks: [...step.tasks],
        })) as Prisma.InputJsonValue,
      },
    });
    if (!count) throw new NotFoundException('Roadmap not found');

    const updated = await this.prisma.roadmap.findFirst({
      where: { id, userId: userTagId },
    });
    if (!updated) throw new NotFoundException('Roadmap not found');
    return this.withSteps(updated);
  }

  async deleteRoadmap(id: string, userTagId: string) {
    const { count } = await this.prisma.roadmap.deleteMany({
      where: { id, userId: userTagId },
    });
    if (!count) throw new NotFoundException('Roadmap not found');
    return { id };
  }

  private withSteps<T extends { steps: unknown }>(row: T) {
    return { ...row, steps: Array.isArray(row.steps) ? row.steps : [] };
  }
}
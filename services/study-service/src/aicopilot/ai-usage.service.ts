import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export const AI_DAILY_LIMITS = {
  chatMessages: 50,
  roadmapGenerations: 10,
} as const;

type UsageRow = {
  chatMessages: number;
  roadmapGenerations: number;
};

type UsageKind = keyof typeof AI_DAILY_LIMITS;

@Injectable()
export class AiUsageService {
  private readonly logger = new Logger(AiUsageService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getDailyUsage(userTagId: string) {
    await this.requireUser(userTagId);
    const usageDate = this.getUtcDate();
    const row = await this.readUsage(userTagId, usageDate);
    return this.toUsageSummary(row, usageDate);
  }

  async consumeChatMessage(userTagId: string) {
    return this.consume(userTagId, 'chatMessages');
  }

  async consumeRoadmapGeneration(userTagId: string) {
    return this.consume(userTagId, 'roadmapGenerations');
  }

  async refundChatMessage(userTagId: string): Promise<void> {
    try {
      await this.prisma.$executeRaw`
        UPDATE "study"."AiDailyUsage"
        SET "chatMessages" = GREATEST("chatMessages" - 1, 0), "updatedAt" = NOW()
        WHERE "userId" = ${userTagId} AND "usageDate" = ${this.getUtcDate()}::date
      `;
    } catch (error) {
      this.logger.error(`Chat usage refund failed: ${(error as Error).message}`);
    }
  }

  async refundRoadmapGeneration(userTagId: string): Promise<void> {
    try {
      await this.prisma.$executeRaw`
        UPDATE "study"."AiDailyUsage"
        SET "roadmapGenerations" = GREATEST("roadmapGenerations" - 1, 0), "updatedAt" = NOW()
        WHERE "userId" = ${userTagId} AND "usageDate" = ${this.getUtcDate()}::date
      `;
    } catch (error) {
      this.logger.error(`Roadmap usage refund failed: ${(error as Error).message}`);
    }
  }

  private async consume(userTagId: string, usageKind: UsageKind) {
    await this.requireUser(userTagId);
    const usageDate = this.getUtcDate();
    const limit = AI_DAILY_LIMITS[usageKind];
    const isChat = usageKind === 'chatMessages';
    const rows = isChat
      ? await this.prisma.$queryRaw<UsageRow[]>`
          INSERT INTO "study"."AiDailyUsage"
            ("userId", "usageDate", "chatMessages", "roadmapGenerations", "updatedAt")
          VALUES (${userTagId}, ${usageDate}::date, 1, 0, NOW())
          ON CONFLICT ("userId", "usageDate")
          DO UPDATE SET
            "chatMessages" = "AiDailyUsage"."chatMessages" + 1,
            "updatedAt" = NOW()
          WHERE "AiDailyUsage"."chatMessages" < ${limit}
          RETURNING "chatMessages", "roadmapGenerations"
        `
      : await this.prisma.$queryRaw<UsageRow[]>`
          INSERT INTO "study"."AiDailyUsage"
            ("userId", "usageDate", "chatMessages", "roadmapGenerations", "updatedAt")
          VALUES (${userTagId}, ${usageDate}::date, 0, 1, NOW())
          ON CONFLICT ("userId", "usageDate")
          DO UPDATE SET
            "roadmapGenerations" = "AiDailyUsage"."roadmapGenerations" + 1,
            "updatedAt" = NOW()
          WHERE "AiDailyUsage"."roadmapGenerations" < ${limit}
          RETURNING "chatMessages", "roadmapGenerations"
        `;

    if (rows.length === 0) {
      const currentUsage = await this.readUsage(userTagId, usageDate);
      const summary = this.toUsageSummary(currentUsage, usageDate);
      const message = isChat
        ? `Daily AI chat limit reached (${limit} messages). Resets at ${summary.resetsAt}.`
        : `Daily roadmap generation limit reached (${limit} generations). Resets at ${summary.resetsAt}.`;
      throw new HttpException({ message, usage: summary }, HttpStatus.TOO_MANY_REQUESTS);
    }

    return this.toUsageSummary(rows[0], usageDate);
  }

  private async readUsage(userTagId: string, usageDate: string): Promise<UsageRow | undefined> {
    const rows = await this.prisma.$queryRaw<UsageRow[]>`
      SELECT "chatMessages", "roadmapGenerations"
      FROM "study"."AiDailyUsage"
      WHERE "userId" = ${userTagId} AND "usageDate" = ${usageDate}::date
    `;
    return rows[0];
  }

  private toUsageSummary(row: UsageRow | undefined, usageDate: string) {
    const chatMessages = row?.chatMessages ?? 0;
    const roadmapGenerations = row?.roadmapGenerations ?? 0;
    const reset = new Date(`${usageDate}T00:00:00.000Z`);
    reset.setUTCDate(reset.getUTCDate() + 1);
    return {
      date: usageDate,
      resetsAt: reset.toISOString(),
      chatMessages: {
        used: chatMessages,
        limit: AI_DAILY_LIMITS.chatMessages,
        remaining: Math.max(0, AI_DAILY_LIMITS.chatMessages - chatMessages),
      },
      roadmapGenerations: {
        used: roadmapGenerations,
        limit: AI_DAILY_LIMITS.roadmapGenerations,
        remaining: Math.max(0, AI_DAILY_LIMITS.roadmapGenerations - roadmapGenerations),
      },
    };
  }

  private getUtcDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private async requireUser(userTagId: string) {
    const user = await this.prisma.user.findUnique({
      where: { userTagId },
      select: { userTagId: true },
    });
    if (!user) throw new NotFoundException('User not found');
  }
}
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpException,
  Logger,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { GenerateRoadmapDto } from '../dto/notes.dto.js';
import { AiCopilotService } from '../aicopilot/aicopilot.service.js';
import { AiUsageService } from '../aicopilot/ai-usage.service.js';
import { RoadmapsService } from './roadmaps.service.js';

@Controller('roadmaps')
export class RoadmapsController {
  private readonly logger = new Logger(RoadmapsController.name);

  constructor(
    private readonly roadmapsService: RoadmapsService,
    private readonly aiCopilotService: AiCopilotService,
    private readonly aiUsageService: AiUsageService,
  ) {}

  @Get()
  async findRoadmaps(@Headers('x-user-tag') userTagId?: string) {
    const tag = this.requireUserTag(userTagId);
    await this.roadmapsService.requireUser(tag);
    return this.roadmapsService.findRoadmaps(tag);
  }

  @Get(':id')
  async findRoadmap(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.roadmapsService.requireUser(tag);
    return this.roadmapsService.findRoadmap(id, tag);
  }

  @Post()
  async createRoadmap(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Body() body: GenerateRoadmapDto,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.roadmapsService.requireUser(tag);

    try {
      await this.aiUsageService.consumeRoadmapGeneration(tag);
    } catch (error) {
      this.logger.warn(`Roadmap quota check failed: ${(error as Error).message}`);
      return {
        success: false as const,
        message: this.messageFrom(error, 'Could not verify your daily usage. Please try again.'),
      };
    }

    try {
      const generated = await this.aiCopilotService.generateRoadmap(body);
      if (!generated.ok) {
        await this.aiUsageService.refundRoadmapGeneration(tag);
        return { success: false as const, message: generated.message };
      }
      const roadmap = await this.roadmapsService.createRoadmap(
        tag,
        String(body?.goal ?? ''),
        generated.roadmap,
      );
      return { success: true as const, roadmap };
    } catch (error) {
      this.logger.error(`Roadmap creation failed: ${(error as Error).stack ?? error}`);
      await this.aiUsageService.refundRoadmapGeneration(tag);
      return {
        success: false as const,
        message: 'Could not save the roadmap. Please try again.',
      };
    }
  }

  @Delete(':id')
  async deleteRoadmap(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.roadmapsService.requireUser(tag);
    return this.roadmapsService.deleteRoadmap(id, tag);
  }

  private messageFrom(error: unknown, fallback: string): string {
    if (error instanceof HttpException) {
      const response = error.getResponse();
      if (typeof response === 'object' && response !== null && 'message' in response) {
        return String((response as { message: unknown }).message);
      }
      return error.message;
    }
    return fallback;
  }

  private requireUserTag(userTagId?: string): string {
    const tag = userTagId?.trim();
    if (!tag) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    return tag;
  }
}
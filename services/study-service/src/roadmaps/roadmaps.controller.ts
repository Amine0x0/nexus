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
  Put,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { GenerateRoadmapDto } from '../dto/notes.dto.js';
import { CreateRoadmapDto, UpdateRoadmapDto } from '../dto/roadmaps.dto.js';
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
      if (error instanceof HttpException) {
        throw error;
      }
      throw new ServiceUnavailableException(
        'Could not verify your daily usage. Please try again.',
      );
    }

    try {
      const generated = await this.aiCopilotService.generateRoadmap(body);
      const roadmap = await this.roadmapsService.createRoadmap(
        tag,
        String(body?.goal ?? ''),
        generated,
      );
      return { success: true as const, roadmap };
    } catch (error) {
      const details = error instanceof Error ? error.stack ?? error.message : String(error);
      this.logger.error(`Roadmap creation failed: ${details}`);
      await this.aiUsageService.refundRoadmapGeneration(tag);
      throw error;
    }
  }

  @Post('custom')
  async createCustomRoadmap(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Body() body: CreateRoadmapDto,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.roadmapsService.requireUser(tag);
    return this.roadmapsService.createCustomRoadmap(tag, body);
  }

  @Put(':id')
  async updateRoadmap(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
    @Body() body: UpdateRoadmapDto,
  ) {
    const tag = this.requireUserTag(userTagId);
    await this.roadmapsService.requireUser(tag);
    return this.roadmapsService.updateRoadmap(id, tag, body);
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

  private requireUserTag(userTagId?: string): string {
    const tag = userTagId?.trim();
    if (!tag) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    return tag;
  }
}
import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { ScheduleService } from './schedule.service.js';
import { CreateScheduleDto } from './dto/create-schedule.dto.js';
import { UpdateScheduleDto } from './dto/update-schedule.dto.js';

@Controller('schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Get()
  async findAll(
    @Headers('x-user-tag') userTagId?: string,
    @Query('tag') tag?: string,
    @Query('status') status?: string,
  ) {
    const tagId = this.requireUserTag(userTagId);
    const user = await this.scheduleService.requireUser(tagId);
    return this.scheduleService.findAll(user.id, tag, status);
  }

  @Post()
  async create(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Body() createScheduleDto: CreateScheduleDto,
  ) {
    const tagId = this.requireUserTag(userTagId);
    const user = await this.scheduleService.requireUser(tagId);
    return this.scheduleService.create(user.id, createScheduleDto);
  }

  @Get('user/by-tag/:userTagId')
  findUserByTag(@Param('userTagId') userTagId: string) {
    return this.scheduleService.findUserByTag(userTagId);
  }

  @Get('user')
  findUser(
    @Query('userTagId') userTagId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.scheduleService.findUser(userTagId, userId);
  }

  @Get(':id')
  async findOne(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
  ) {
    const tagId = this.requireUserTag(userTagId);
    const user = await this.scheduleService.requireUser(tagId);
    return this.scheduleService.findOne(id, user.id);
  }

  @Patch(':id')
  async update(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
    @Body() updateScheduleDto: UpdateScheduleDto,
  ) {
    const tagId = this.requireUserTag(userTagId);
    const user = await this.scheduleService.requireUser(tagId);
    return this.scheduleService.update(id, user.id, updateScheduleDto);
  }

  @Delete(':id')
  async remove(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Param('id') id: string,
  ) {
    const tagId = this.requireUserTag(userTagId);
    const user = await this.scheduleService.requireUser(tagId);
    return this.scheduleService.remove(id, user.id);
  }

  private requireUserTag(userTagId?: string): string {
    const tag = userTagId?.trim();
    if (!tag) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    return tag;
  }
}

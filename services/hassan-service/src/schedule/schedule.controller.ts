import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { ScheduleService } from './schedule.service.js';
import { CreateScheduleDto } from './dto/create-schedule.dto.js';
import { UpdateScheduleDto } from './dto/update-schedule.dto.js';

@Controller('schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Post()
  create(@Body() createScheduleDto: CreateScheduleDto) {
    return this.scheduleService.create(createScheduleDto);
  }

  @Get()
  async findAll(
    @Query('userId') userId?: string,
    @Query('userTagId') userTagId?: string,
  ) {
    return await this.scheduleService.findAll(userId, userTagId);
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
  findOne(@Param('id') id: string) {
    return this.scheduleService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateScheduleDto: UpdateScheduleDto) {
    return this.scheduleService.update(id, updateScheduleDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.scheduleService.remove(id);
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ScheduleService } from './schedule.service.js';
import { CreateScheduleDto } from './dto/create-schedule.dto.js';
import { UpdateScheduleDto } from './dto/update-schedule.dto.js';
import { BulkDeleteDto, ImportScheduleDto } from './dto/import-schedule.dto.js';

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

  /**
   * Bulk import. Declared before the `:id` routes: Nest matches in declaration
   * order, so `POST /schedule/import` would otherwise be handled by `@Post()`.
   */
  @Post('import')
  async importAll(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Body() dto: ImportScheduleDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.scheduleService.importSchedules(
      this.requireUserTag(userTagId),
      dto,
    );
    // A dry run only reports what would change (200); a real run creates rows
    // (201, Nest's default for POST). Both are declared in openapi.json.
    res.status(dto.dryRun ? HttpStatus.OK : HttpStatus.CREATED);
    return result;
  }

  @Get('export')
  async exportAll(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Res({ passthrough: true }) res: Response,
    @Query('format') format?: string,
  ) {
    const tag = this.requireUserTag(userTagId);
    const result = await this.scheduleService.exportSchedules(
      tag,
      format === 'csv' ? 'csv' : 'json',
    );
    if (result.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="schedules.csv"');
    }
    return result.body;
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

  @Delete('bulk')
  async bulkRemove(
    @Headers('x-user-tag') userTagId: string | undefined,
    @Body() dto: BulkDeleteDto,
  ) {
    return this.scheduleService.removeMany(this.requireUserTag(userTagId), dto.ids);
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

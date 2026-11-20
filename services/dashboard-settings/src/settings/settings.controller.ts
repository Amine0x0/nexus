import {
  Controller,
  Get,
  Put,
  Body,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { SettingsService } from './settings.service.js';
import { UpdateSettingDto } from './dto/update-setting.dto.js';

@Controller(['settings', 'api/settings'])
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // 1. GET /settings or GET /api/settings
  @Get()
  async getSettings(@Headers('x-user-tag') userTag?: string) {
    const activeTag = userTag?.trim();
    if (!activeTag) {
      throw new UnauthorizedException('x-user-tag header is required');
    }
    return this.settingsService.getSettings(activeTag);
  }

  // 2. PUT /settings or PUT /api/settings
  @Put()
  async updateSettings(
    @Body() body: UpdateSettingDto,
    @Headers('x-user-tag') userTag?: string,
  ) {
    const activeTag = userTag?.trim() || body.userTagId?.trim() || body.userTag?.trim();
    if (!activeTag) {
      throw new UnauthorizedException('x-user-tag header or userTag in body is required');
    }
    return this.settingsService.updateSettings(activeTag, body);
  }
}

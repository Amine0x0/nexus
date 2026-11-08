import {
  Controller,
  Get,
  Put,
  Body,
  Headers,
} from '@nestjs/common';
import { SettingsService } from './settings.service.js';
import { UpdateSettingDto } from './dto/update-setting.dto.js';

@Controller(['settings', 'api/settings'])
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // 1. GET /settings awla GET /api/settings
  @Get()
  async getSettings(@Headers('x-user-tag') userTag?: string) {
    const activeTag = userTag?.trim() || '@hassan_d';
    return this.settingsService.getSettings(activeTag);
  }

  // 2. PUT /settings awla PUT /api/settings
  @Put()
  async updateSettings(
    @Body() body: UpdateSettingDto,
    @Headers('x-user-tag') userTag?: string,
  ) {
    const activeTag =
      userTag?.trim() || body.userTagId || body.userTag || '@hassan_d';
    return this.settingsService.updateSettings(activeTag, body);
  }
}

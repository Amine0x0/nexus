import { Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';

@Controller(['dashboard', 'api/dashboard'])
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  async getDashboard(
    @Headers('x-user-tag') userTagHeader?: string,
    @Query('userTagId') queryTag?: string,
    @Query('fresh') fresh?: string,
  ) {
    const activeTag = userTagHeader?.trim() || queryTag?.trim() || 'hassan';
    const skipCache = fresh === 'true' || fresh === '1';
    return this.dashboardService.getDashboard(activeTag, skipCache);
  }

  @Post('cache/invalidate')
  async invalidateCache(
    @Headers('x-user-tag') userTagHeader?: string,
    @Query('userTagId') queryTag?: string,
  ) {
    const activeTag = userTagHeader?.trim() || queryTag?.trim() || 'hassan';
    await this.dashboardService.invalidateCache(activeTag);
    return { success: true, message: `Dashboard cache invalidated for ${activeTag}` };
  }
}

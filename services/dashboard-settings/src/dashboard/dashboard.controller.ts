import { Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';

@Controller(['dashboard', 'api/dashboard'])
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  async getDashboard(
    @Headers('x-user-tag') userTagHeader?: string,
    @Query('userTagId') queryTag?: string,
  ) {
    const activeTag = userTagHeader?.trim() || queryTag?.trim() || 'hassan';
    return this.dashboardService.getDashboard(activeTag);
  }

  @Post('cache/invalidate')
  async invalidateCache(
    @Headers('x-user-tag') userTagHeader?: string,
    @Query('userTagId') queryTag?: string,
  ) {
    const activeTag = userTagHeader?.trim() || queryTag?.trim() || 'hassan';
    return { success: true, message: `Dashboard cache is disabled for ${activeTag}` };
  }
}

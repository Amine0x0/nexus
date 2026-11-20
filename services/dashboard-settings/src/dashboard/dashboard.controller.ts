import {
  Controller,
  Get,
  Headers,
  Post,
  Query,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';
import {
  GetDashboardQueryDto,
  InvalidateDashboardQueryDto,
} from './dto/dashboard-query.dto.js';

@Controller(['dashboard', 'api/dashboard'])
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  async getDashboard(
    @Headers('x-user-tag') userTagHeader?: string,
    @Query() query?: GetDashboardQueryDto,
  ) {
    const activeTag = userTagHeader?.trim() || query?.userTagId?.trim();
    if (!activeTag) {
      throw new UnauthorizedException(
        'x-user-tag header or userTagId query parameter is required',
      );
    }
    const skipCache = query?.fresh === 'true' || query?.fresh === '1';
    return this.dashboardService.getDashboard(activeTag, skipCache);
  }

  @Post('cache/invalidate')
  async invalidateCache(
    @Headers('x-user-tag') userTagHeader?: string,
    @Query() query?: InvalidateDashboardQueryDto,
  ) {
    const activeTag = userTagHeader?.trim() || query?.userTagId?.trim();
    if (!activeTag) {
      throw new UnauthorizedException(
        'x-user-tag header or userTagId query parameter is required',
      );
    }
    const cleanTag = activeTag.replace(/^@/, '');
    await this.dashboardService.invalidateCache(cleanTag);
    return {
      success: true,
      message: `Dashboard cache invalidated for "${cleanTag}"`,
    };
  }
}

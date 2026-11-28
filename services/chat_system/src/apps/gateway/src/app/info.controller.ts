import { Controller, Get, Post, Req, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { RegistryService } from './registry.service';
import { SessionLoader } from './session-loader.service';

@Controller('gateway')
export class InfoController {
  constructor(
    private readonly registry: RegistryService,
    private readonly loader: SessionLoader,
  ) {}

  @Post('url')
  url() {
    return {
      url:
        process.env.GATEWAY_PUBLIC_URL ??
        `ws://localhost:${process.env.GATEWAY_PORT ?? process.env.PORT ?? 3001}/gateway`,
    };
  }

  @Get('stats')
  async stats(@Req() request: { headers: { 'x-user-tag'?: string | string[] } }) {
    const raw = request.headers['x-user-tag'];
    const userTagId = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    if (!userTagId) throw new UnauthorizedException();
    let session;
    try {
      session = await this.loader.load(userTagId);
    } catch {
      throw new ServiceUnavailableException('Database temporarily unavailable');
    }
    if (!session) throw new UnauthorizedException();
    return this.registry.stats();
  }
}
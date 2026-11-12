import { Logger } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  private readonly logger = new Logger(GoogleAuthGuard.name);

  handleRequest<TUser = any>(err: any, user: TUser): TUser {
    if (err) this.logger.warn(`Google OAuth error: ${err.message ?? err}`);
    return (user || null) as TUser;
  }
}

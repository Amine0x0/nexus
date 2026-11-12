import { Injectable, Logger } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class IntraAuthGuard extends AuthGuard('intra42') {
  private readonly logger = new Logger(IntraAuthGuard.name);

  handleRequest<TUser = any>(err: any, user: TUser): TUser {
    if (err) this.logger.warn(`Intra42 OAuth error: ${err.message ?? err}`);
    return (user || null) as TUser;
  }
}

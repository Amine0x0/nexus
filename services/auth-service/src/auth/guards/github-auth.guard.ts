import { Logger } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GithubAuthGuard extends AuthGuard('github') {
  private readonly logger = new Logger(GithubAuthGuard.name);

  handleRequest<TUser = any>(err: any, user: TUser): TUser {
    if (err) this.logger.warn(`GitHub OAuth error: ${err.message ?? err}`);
    return (user || null) as TUser;
  }
}



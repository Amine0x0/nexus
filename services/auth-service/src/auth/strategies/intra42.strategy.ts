import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { Strategy } from 'passport-oauth2';
import { CookieStateStore } from './oauth-state.store.js';
import { mirrorIntraAvatar } from './avatar.util.js';

@Injectable()
export class IntraStrategy extends PassportStrategy(Strategy, 'intra42') {
  constructor(private readonly config: ConfigService) {
    super({
      authorizationURL: 'https://api.intra.42.fr/oauth/authorize',
      tokenURL: 'https://api.intra.42.fr/oauth/token',
      clientID: config.getOrThrow('INTR42_CLIENT_ID'),
      clientSecret: config.getOrThrow('INTR42_CLIENT_SECRET'),
      callbackURL: config.getOrThrow('INTR42_CALLBACK_URL'),
      scope: ['public'],
      store: new CookieStateStore(),
    });
  }

  async validate(accessToken: string) {
    const res = await fetch('https://api.intra.42.fr/v2/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error('Failed to fetch 42 profile');
    const me: {
      id: number;
      email: string;
      login: string;
      image?: {
        link?: string | null;
        versions?: {
          large?: string | null;
          medium?: string | null;
          small?: string | null;
          micro?: string | null;
        };
      };
    } = await res.json();

    const source = me.image?.versions?.medium ?? me.image?.link ?? null;
    const avatarUrl = source
      ? await mirrorIntraAvatar(
          source,
          accessToken,
          String(me.id),
          this.config.getOrThrow<string>('AVATAR_DIR'),
          this.config.getOrThrow<string>('AVATAR_PUBLIC_BASE'),
        )
      : null;

    return {
      provider: 'intra42',
      providerId: String(me.id),
      email: me.email.trim().toLowerCase(),
      username: me.login,
      avatarUrl,
      emailVerified: true,
    };
  }
}

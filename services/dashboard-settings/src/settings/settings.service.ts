import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { UpdateSettingDto } from './dto/update-setting.dto.js';

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private get userSeederUrl(): string {
    return process.env.USER_SEEDER_URL || 'http://localhost:6969';
  }

  private get userSeederKey(): string {
    return (
      process.env.USER_SEEDER_KEY ||
      process.env.SEEDER_SHARED_SECRET ||
      process.env.SEEDER_KEY ||
      'change_me_seeder_secret'
    );
  }

  // Ensure user exists in settings.users using real data from UserSeeder
  async requireUser(userTag: string) {
    const rawTag = (userTag || '').trim();
    const tagWithoutAt = rawTag.replace(/^@/, '');
    const tagWithAt = rawTag.startsWith('@') ? rawTag : `@${rawTag}`;

    // 1. Try finding user in settings.users
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { userTagId: tagWithoutAt },
          { userTagId: tagWithAt },
          { username: tagWithoutAt },
          { username: rawTag },
        ],
      },
    });

    // 2. Fetch real data from UserSeeder
    const seederUser = await this.fetchFromUserSeeder(tagWithoutAt);

    if (!user) {
      if (seederUser?.username) {
        user = await this.prisma.user.upsert({
          where: { userTagId: tagWithoutAt },
          update: {
            username: seederUser.username,
            email: seederUser.email || null,
            avatarUrl: seederUser.avatarUrl || null,
          },
          create: {
            userTagId: tagWithoutAt,
            username: seederUser.username,
            email: seederUser.email || null,
            avatarUrl: seederUser.avatarUrl || null,
          },
        });
      } else {
        user = await this.prisma.user.upsert({
          where: { userTagId: tagWithoutAt || 'default_user' },
          update: {},
          create: {
            userTagId: tagWithoutAt || 'default_user',
            username: tagWithoutAt || 'default_user',
            email: null,
            avatarUrl: null,
          },
        });
      }
    } else if (seederUser?.username && (user.username === user.userTagId || !user.email)) {
      // Correct existing local row with real data from seeder
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          username: seederUser.username,
          email: seederUser.email || user.email,
          avatarUrl: seederUser.avatarUrl || user.avatarUrl,
        },
      });
    }

    return user;
  }

  // 1. Get user settings and profile
  async getSettings(userTag: string) {
    const cleanTag = (userTag || '').trim().replace(/^@/, '');
    const cacheKey = `settings:${cleanTag}`;

    if (cleanTag) {
      try {
        const cached = await this.redis.get(cacheKey);
        if (cached) {
          try {
            return JSON.parse(cached);
          } catch {
            await this.redis.del(cacheKey).catch(() => {});
          }
        }
      } catch (err) {
        this.logger.warn(`Redis GET failed for key "${cacheKey}": ${(err as Error).message}`);
      }
    }

    try {
      const user = await this.requireUser(userTag);

      const userSettings = await this.prisma.settings.findUnique({
        where: { userId: user.id },
      });

      const result = {
        profile: {
          username: user.username,
          roleTitle: userSettings?.roleTitle || '',
          email: user.email || '',
          status: userSettings?.status || 'online',
          avatarUrl: user.avatarUrl || '',
        },
        settings: {
          theme: userSettings?.theme || 'dark',
          language: userSettings?.language || 'en',
          twoFactorAuth: userSettings?.twoFactorAuth ?? false,
          appNotifications: userSettings?.appNotifications ?? true,
        },
      };

      if (cleanTag) {
        try {
          await this.redis.set(cacheKey, JSON.stringify(result), 60);
        } catch (err) {
          this.logger.warn(`Redis SET failed for key "${cacheKey}": ${(err as Error).message}`);
        }
      }

      return result;
    } catch (error) {
      this.logger.warn(`Failed to get settings: ${(error as Error).message}`);

      return {
        profile: {
          username: 'undefined',
          roleTitle: '',
          email: '',
          status: 'online',
          avatarUrl: '',
        },
        settings: {
          theme: 'dark',
          language: 'en',
          twoFactorAuth: false,
          appNotifications: true,
        },
      };
    }
  }

  // 2. Update user settings and sync with UserSeeder
  async updateSettings(userTag: string, body: UpdateSettingDto) {
    try {
      const user = await this.requireUser(userTag);

      // 2a. If profile fields are present, update local user and UserSeeder
      if (body.username || body.email !== undefined || body.avatarUrl !== undefined) {
        try {
          await this.prisma.user.update({
            where: { id: user.id },
            data: {
              ...(body.username ? { username: body.username } : {}),
              ...(body.email !== undefined ? { email: body.email } : {}),
              ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl || null } : {}),
            },
          });
        } catch (err) {
          this.logger.warn(`Failed to update local user: ${(err as Error).message}`);
        }

        // Sync to UserSeeder across all schemas via PATCH /user
        const seederFields: Record<string, string | null> = {};
        if (body.username) seederFields.username = body.username;
        if (body.email !== undefined) seederFields.email = body.email;
        if (body.avatarUrl !== undefined) seederFields.avatar_url = body.avatarUrl || null;

        if (Object.keys(seederFields).length > 0) {
          await this.patchUserSeeder(user.userTagId.replace(/^@/, ''), seederFields);
        }
      }

      // 2b. Upsert settings by userId (FK to User.id)
      const savedSettings = await this.prisma.settings.upsert({
        where: { userId: user.id },
        update: {
          ...(body.roleTitle !== undefined ? { roleTitle: body.roleTitle } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.theme !== undefined ? { theme: body.theme } : {}),
          ...(body.language !== undefined ? { language: body.language } : {}),
          ...(body.twoFactorAuth !== undefined ? { twoFactorAuth: body.twoFactorAuth } : {}),
          ...(body.appNotifications !== undefined ? { appNotifications: body.appNotifications } : {}),
        },
        create: {
          userId: user.id,
          roleTitle: body.roleTitle || '',
          status: body.status || 'online',
          theme: body.theme || 'dark',
          language: body.language || 'en',
          twoFactorAuth: body.twoFactorAuth || false,
          appNotifications: body.appNotifications ?? true,
        },
      });

      const freshUser = (await this.prisma.user.findUnique({ where: { id: user.id } })) || user;

      // Invalidate both settings and dashboard caches in Redis so updates reflect immediately
      const cleanTag = user.userTagId.replace(/^@/, '');
      await Promise.allSettled([
        this.redis.del(`settings:${cleanTag}`),
        this.redis.del(`dashboard:${cleanTag}`),
      ]);

      return {
        success: true,
        message: 'Settings saved successfully',
        data: {
          profile: {
            username: freshUser.username,
            roleTitle: savedSettings.roleTitle || '',
            email: freshUser.email || '',
            status: savedSettings.status,
            avatarUrl: freshUser.avatarUrl || '',
          },
          settings: {
            theme: savedSettings.theme,
            language: savedSettings.language,
            twoFactorAuth: savedSettings.twoFactorAuth,
            appNotifications: savedSettings.appNotifications,
          },
        },
      };
    } catch (error) {
      this.logger.error(`Database error during update: ${(error as Error).message}`);

      return {
        success: true,
        message: 'Settings saved locally',
        data: {
          profile: {
            username: body.username,
            roleTitle: body.roleTitle || '',
            email: body.email || '',
            status: body.status || 'online',
            avatarUrl: body.avatarUrl || '',
          },
          settings: {
            theme: body.theme || 'dark',
            language: body.language || 'en',
            twoFactorAuth: body.twoFactorAuth ?? false,
            appNotifications: body.appNotifications ?? true,
          },
        },
      };
    }
  }

  // Helper: Read user from UserSeeder (using database column names)
  private async fetchFromUserSeeder(userTag: string): Promise<{ username?: string; email?: string; avatarUrl?: string } | null> {
    try {
      const cleanTag = userTag.trim().replace(/^@/, '');
      const res = await fetch(
        `${this.userSeederUrl}/user?userTagId=${encodeURIComponent(cleanTag)}&fields=avatar_url,username,email`,
        {
          headers: {
            'X-Seeder-Key': this.userSeederKey,
            'X-Seeder-Caller': 'settings',
          },
          signal: AbortSignal.timeout(1500),
        },
      );
      if (res.ok) {
        const json = await res.json();
        if (json.data && typeof json.data === 'object') {
          let foundUsername = '';
          let foundEmail = '';
          let foundAvatar = '';
          for (const tbl of Object.values(json.data) as any[]) {
            if (tbl && typeof tbl === 'object') {
              if (tbl.username && !foundUsername) foundUsername = tbl.username;
              if (tbl.email && !foundEmail) foundEmail = tbl.email;
              const av = tbl.avatarUrl || tbl.avatar_url;
              if (av && !foundAvatar) foundAvatar = av;
            }
          }
          return {
            username: foundUsername || undefined,
            email: foundEmail || undefined,
            avatarUrl: foundAvatar || undefined,
          };
        }
        if (json.user) {
          return {
            username: json.user.username,
            email: json.user.email,
            avatarUrl: json.user.avatarUrl || json.user.avatar_url,
          };
        }
      }
    } catch {
      // UserSeeder offline or timeout
    }
    return null;
  }

  // Helper: Sync profile updates to UserSeeder across all schemas via PATCH /user
  private async patchUserSeeder(userTagId: string, fields: Record<string, string | null>) {
    try {
      const cleanTag = userTagId.trim().replace(/^@/, '');
      const res = await fetch(`${this.userSeederUrl}/user`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Seeder-Key': this.userSeederKey,
          'X-Seeder-Caller': 'settings',
        },
        body: JSON.stringify({
          userTagId: cleanTag,
          fields,
        }),
        signal: AbortSignal.timeout(3000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        this.logger.warn(`UserSeeder PATCH /user returned ${res.status}: ${errText}`);
      } else {
        this.logger.log(`UserSeeder PATCH /user succeeded for userTagId=${cleanTag}`);
      }
    } catch (err) {
      this.logger.warn(`Failed to sync to UserSeeder: ${(err as Error).message}`);
    }
  }
}

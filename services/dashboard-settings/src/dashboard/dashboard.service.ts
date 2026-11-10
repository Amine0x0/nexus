import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

export interface DashboardMetric {
  totalTasks: number;
  completedTasks: number;
  upcomingTasks: number;
  totalNotes: number;
  peersCount: number;
  roomsCount: number;
}

export interface DashboardPayload {
  profile: {
    username: string;
    userTag: string;
    email: string;
    avatarUrl: string;
    roleTitle: string;
    currentActivity: string;
    status: string;
  };
  schedules: any[];
  notes: any[];
  peers: any[];
  metrics: DashboardMetric;
  cached?: boolean;
}

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private get userSeederUrl(): string {
    return process.env.USER_SEEDER_URL || 'http://user-seeder:6969';
  }

  private get userSeederKey(): string {
    return (
      process.env.USER_SEEDER_KEY ||
      process.env.SEEDER_SHARED_SECRET ||
      process.env.SEEDER_KEY ||
      'change_me_seeder_secret'
    );
  }

  private get scheduleServiceUrl(): string {
    return process.env.SCHEDULE_SERVICE_URL || 'http://hassan-service:3002';
  }

  private get studyServiceUrl(): string {
    return process.env.STUDY_SERVICE_URL || 'http://study-service:3000';
  }

  private get chatServiceUrl(): string {
    return process.env.CHAT_SERVICE_URL || 'http://chat-system:3000';
  }

  async getDashboard(rawTag: string, skipCache = false): Promise<DashboardPayload> {
    const userTag = (rawTag || '').trim();
    const cleanTag = userTag.replace(/^@/, '');
    const tagWithAt = userTag.startsWith('@') ? userTag : `@${userTag}`;
    const cacheKey = `dashboard:${cleanTag}`;

    // 1. Check Redis Cache (unless skipCache is requested)
    if (!skipCache) {
      const cachedData = await this.redis.get(cacheKey);
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData) as DashboardPayload;
          parsed.cached = true;
          return parsed;
        } catch (e) {
          this.logger.warn(`Failed to parse cached dashboard data: ${(e as Error).message}`);
        }
      }
    }

    // 2. Fetch parallel data across microservices
    const [
      userSeederRes,
      scheduleRes,
      studyRes,
      chatRes,
      collectivesRes,
      localSettings,
      otherUsersRes,
    ] = await Promise.allSettled([
      // Profile & Presence from UserSeeder
      fetch(
        `${this.userSeederUrl}/user?userTagId=${encodeURIComponent(cleanTag)}&fields=username,avatar_url,email,role_title,current_activity,last_presence`,
        {
          headers: {
            'X-Seeder-Key': this.userSeederKey,
            'X-Seeder-Caller': 'dashboard',
          },
          signal: AbortSignal.timeout(3000),
        },
      ).then(async (r) => (r.ok ? r.json() : null)),

      // Schedules & Tasks from Schedule Service (hassan-service)
      fetch(`${this.scheduleServiceUrl}/schedule`, {
        headers: {
          'x-user-tag': cleanTag,
        },
        signal: AbortSignal.timeout(3000),
      }).then(async (r) => {
        if (r.ok) return r.json();
        const altRes = await fetch(`${this.scheduleServiceUrl}/schedule`, {
          headers: { 'x-user-tag': tagWithAt },
          signal: AbortSignal.timeout(3000),
        }).catch(() => null);
        return altRes?.ok ? altRes.json() : [];
      }).catch(() => []),

      // Notes & Folders from Study Service
      fetch(`${this.studyServiceUrl}/api/study/notes`, {
        headers: {
          'x-user-tag': cleanTag,
        },
        signal: AbortSignal.timeout(3000),
      }).then(async (r) => {
        if (r.ok) return r.json();
        const altRes = await fetch(`${this.studyServiceUrl}/api/study/notes`, {
          headers: { 'x-user-tag': tagWithAt },
          signal: AbortSignal.timeout(3000),
        }).catch(() => null);
        return altRes?.ok ? altRes.json() : [];
      }).catch(() => []),

      // Chat Users (Peers) from Chat System
      fetch(`${this.chatServiceUrl}/api/users`, {
        headers: {
          'x-user-tag': cleanTag,
        },
        signal: AbortSignal.timeout(3000),
      }).then(async (r) => (r.ok ? r.json() : [])),

      // Live Study Rooms (Collectives) from Chat System
      fetch(`${this.chatServiceUrl}/api/collectives`, {
        headers: {
          'x-user-tag': cleanTag,
        },
        signal: AbortSignal.timeout(3000),
      }).then(async (r) => (r.ok ? r.json() : [])),

      // Local Settings Profile from settings.settings schema
      this.prisma.user
        .findFirst({
          where: {
            OR: [{ userTagId: cleanTag }, { userTagId: tagWithAt }, { username: cleanTag }],
          },
          include: { settings: true },
        })
        .catch(() => null),

      // Other campus peers from settings.users (real users in database, excluding current user)
      this.prisma.user
        .findMany({
          where: {
            NOT: {
              OR: [{ userTagId: cleanTag }, { userTagId: tagWithAt }, { username: cleanTag }],
            },
          },
          include: { settings: true },
          take: 10,
        })
        .catch(() => []),
    ]);

    // 3. Extract and normalize responses
    const seederPayload = userSeederRes.status === 'fulfilled' ? userSeederRes.value : null;
    const seederChatUser = seederPayload?.data?.['chat.user'];
    const seederScheduleUser = seederPayload?.data?.['schedule.users'];
    const seederSettingsUser = seederPayload?.data?.['settings.users'];
    const seederAuthUser = seederPayload?.data?.['auth.users'];

    const localUser = localSettings.status === 'fulfilled' ? localSettings.value : null;

    const username =
      seederChatUser?.username ||
      seederSettingsUser?.username ||
      seederScheduleUser?.username ||
      seederAuthUser?.username ||
      localUser?.username ||
      cleanTag;

    const email =
      seederSettingsUser?.email ||
      seederScheduleUser?.email ||
      seederAuthUser?.email ||
      localUser?.email ||
      '';

    const avatarUrl =
      seederChatUser?.avatar_url ||
      seederSettingsUser?.avatar_url ||
      seederScheduleUser?.avatar_url ||
      localUser?.avatarUrl ||
      '';

    const roleTitle =
      localUser?.settings?.roleTitle ||
      seederChatUser?.role_title ||
      '';

    const currentActivity = seederChatUser?.current_activity || 'Online';
    const status = localUser?.settings?.status || seederChatUser?.last_presence || 'online';

    const schedules =
      scheduleRes.status === 'fulfilled' && Array.isArray(scheduleRes.value)
        ? scheduleRes.value
        : [];

    const notes =
      studyRes.status === 'fulfilled' && Array.isArray(studyRes.value)
        ? studyRes.value
        : [];

    const rawChatPeers =
      chatRes.status === 'fulfilled' && Array.isArray(chatRes.value)
        ? chatRes.value
        : [];

    const otherUsersList =
      otherUsersRes.status === 'fulfilled' && Array.isArray(otherUsersRes.value)
        ? otherUsersRes.value
        : [];

    // Filter out any user with admin role or admin title
    const resolvedDbPeers = await Promise.all(
      otherUsersList.map(async (u: any) => {
        const localRole = (u.settings?.roleTitle || '').toLowerCase();
        if (localRole.includes('admin') || u.username.toLowerCase().includes('admin')) {
          return null;
        }

        try {
          const res = await fetch(
            `${this.userSeederUrl}/user?userTagId=${encodeURIComponent(u.userTagId)}&fields=auth.users.role`,
            {
              headers: {
                'X-Seeder-Key': this.userSeederKey,
                'X-Seeder-Caller': 'dashboard',
              },
              signal: AbortSignal.timeout(1500),
            },
          );
          if (res.ok) {
            const json = await res.json();
            const authRole = (json?.data?.['auth.users']?.role || '').toLowerCase();
            if (authRole.includes('admin')) {
              return null;
            }
          }
        } catch {
          // If seeder is unreachable, continue
        }

        return {
          id: u.id,
          name: u.username,
          username: u.username,
          email: u.email || '',
          userTag: `@${u.userTagId}`,
          user_tag: `@${u.userTagId}`,
          avatarUrl: u.avatarUrl || '',
          avatar_url: u.avatarUrl || '',
          status: u.settings?.status || 'online',
        };
      }),
    );

    const dbPeers = resolvedDbPeers.filter(
      (p): p is NonNullable<typeof p> => p !== null,
    );

    // Combine peers, strictly EXCLUDING the currently logged-in user and any admin
    const peers: any[] = [...dbPeers];
    for (const cp of rawChatPeers) {
      const isCurrent = cp.username === username || cp.username === cleanTag;
      const isAdmin =
        (cp.username || '').toLowerCase().includes('admin') ||
        (cp.name || '').toLowerCase().includes('admin');

      if (!isCurrent && !isAdmin && !peers.some((p) => p.username === cp.username)) {
        peers.push({
          id: cp.id,
          name: cp.name || cp.username,
          username: cp.username,
          userTag: `@${cp.username}`,
          user_tag: `@${cp.username}`,
          avatarUrl: cp.avatarUrl || cp.avatar_url || '',
          avatar_url: cp.avatar_url || cp.avatarUrl || '',
          status: 'online',
        });
      }
    }

    // Calculate real metrics from the actual database items
    const completedTasks = schedules.filter(
      (s: any) => s.status === 'finished' || s.status === 'completed',
    ).length;

    const upcomingTasks = schedules.filter(
      (s: any) => s.status === 'upcoming' || s.status === 'now' || s.status === 'active',
    ).length;

    const collectives =
      collectivesRes.status === 'fulfilled' && Array.isArray(collectivesRes.value)
        ? collectivesRes.value
        : [];
    const roomsCount = collectives.length;

    const payload: DashboardPayload = {
      profile: {
        username,
        userTag: tagWithAt,
        email,
        avatarUrl,
        roleTitle,
        currentActivity,
        status,
      },
      schedules,
      notes,
      peers,
      metrics: {
        totalTasks: schedules.length,
        completedTasks,
        upcomingTasks,
        totalNotes: notes.length,
        peersCount: peers.length,
        roomsCount,
      },
      cached: false,
    };

    // 4. Store in Redis Cache with 3s TTL (fast real-time freshness)
    await this.redis.set(cacheKey, JSON.stringify(payload), 3);

    return payload;
  }

  async invalidateCache(rawTag: string): Promise<void> {
    const cleanTag = (rawTag || '').trim().replace(/^@/, '');
    await this.redis.del(`dashboard:${cleanTag}`);
  }
}

import { Injectable, Logger } from '@nestjs/common';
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
    email: string;
    avatarUrl: string;
    roleTitle: string;
    currentActivity: string;
    status: string;
  };
  schedules: unknown[];
  notes: unknown[];
  peers: unknown[];
  metrics: DashboardMetric;
  cached?: boolean;
}

function emptyDashboardPayload(): DashboardPayload {
  return {
    profile: {
      username: '',
      email: '',
      avatarUrl: '',
      roleTitle: '',
      currentActivity: '',
      status: '',
    },
    schedules: [],
    notes: [],
    peers: [],
    metrics: {
      totalTasks: 0,
      completedTasks: 0,
      upcomingTasks: 0,
      totalNotes: 0,
      peersCount: 0,
      roomsCount: 0,
    },
    cached: false,
  };
}

type SeederDashboardPayload = Omit<DashboardPayload, 'profile' | 'peers'> & {
  profile: DashboardPayload['profile'] & { userTag?: string };
  peers: Array<Record<string, unknown> & { userTag?: string; user_tag?: string }>;
};

function withoutDashboardUserTags(payload: SeederDashboardPayload): DashboardPayload {
  const profile = { ...payload.profile };
  delete profile.userTag;
  const peers = payload.peers.map((peer) => {
    const safePeer = { ...peer };
    delete safePeer.userTag;
    delete safePeer.user_tag;
    return safePeer;
  });
  return { ...payload, profile, peers };
}

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly redis: RedisService) {}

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

  async getDashboard(rawTag: string, skipCache = false): Promise<DashboardPayload> {
    const cleanTag = (rawTag || '').trim().replace(/^@/, '');
    const cacheKey = `dashboard:${cleanTag}`;

    // 1. Check Redis Cache
    if (!skipCache) {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as DashboardPayload;
          parsed.cached = true;
          this.logger.log(`[Cache HIT] Serving dashboard for "${cleanTag}" from Redis`);
          return parsed;
        } catch (e) {
          this.logger.warn(`Failed to parse cached dashboard data: ${(e as Error).message}`);
        }
      }
    }

    // 2. Fetch fresh data from user seeder
    this.logger.log(`[Cache MISS] Fetching fresh dashboard data for "${cleanTag}"`);
    const url = `${this.userSeederUrl}/dashboard?userTagId=${encodeURIComponent(cleanTag)}`;

    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          'X-Seeder-Key': this.userSeederKey,
          'X-Seeder-Caller': 'dashboard',
        },
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      return emptyDashboardPayload();
    }

    if (!response.ok) {
      return emptyDashboardPayload();
    }

    const payload = withoutDashboardUserTags(
      (await response.json()) as SeederDashboardPayload,
    );
    payload.cached = false;

    // 3. Store in Redis Cache (30 seconds TTL for fast updates while protecting services)
    await this.redis.set(cacheKey, JSON.stringify(payload), 30);

    return payload;
  }

  async invalidateCache(rawTag: string): Promise<void> {
    const cleanTag = (rawTag || '').trim().replace(/^@/, '');
    const cacheKey = `dashboard:${cleanTag}`;
    this.logger.log(`[Cache INVALIDATE] Clearing dashboard cache for "${cleanTag}"`);
    await this.redis.del(cacheKey);
  }
}


import { Injectable } from '@nestjs/common';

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
  schedules: any[];
  notes: any[];
  peers: any[];
  metrics: DashboardMetric;
  cached?: boolean;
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

  async getDashboard(rawTag: string): Promise<DashboardPayload> {
    const cleanTag = (rawTag || '').trim().replace(/^@/, '');

    const response = await fetch(
      `${this.userSeederUrl}/dashboard?userTagId=${encodeURIComponent(cleanTag)}`,
      {
        headers: {
          'X-Seeder-Key': this.userSeederKey,
          'X-Seeder-Caller': 'dashboard',
        },
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!response.ok) {
      throw new Error(`Dashboard data service error: ${response.status}`);
    }

    const payload = withoutDashboardUserTags(
      (await response.json()) as SeederDashboardPayload,
    );
    payload.cached = false;
    return payload;
  }
}

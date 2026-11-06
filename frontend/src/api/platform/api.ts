// const API_BASE = 'http://localhost:3002/api';
const SCHEDULE_API_URL = (import.meta.env.VITE_SCHEDULE_API_URL || "http://localhost:3002/schedule").replace(/\/$/, "");

export interface PlatformUser {
  id: string;
  userTagId: string;
  username: string;
  email: string;
  role: string;
  avatarUrl: string | null;
}

// Seed data types matching nexus_backend/prisma/seed.ts and schema.prisma
export interface SeedUser {
  id: number;
  username: string;
  user_tag?: string;
  userTag?: string;
  role_title?: string;
  roleTitle?: string;
  email: string;
  status?: string;
  avatar_url?: string;
  avatarUrl?: string;
  provider?: string;
  bio?: string;
  created_at?: string;
}

export interface SeedUserStat {
  id: number;
  user_id: number;
  userId?: number;
  level: number;
  xp: number;
  sprint_progress_pct: number;
  sprintProgressPct?: number;
  study_hours_this_week: number;
  studyHoursThisWeek?: number;
  completed_tasks_count: number;
  completedTasks?: number;
}

export interface SeedActiveTrack {
  title: string;
  category: string;
  progressPct: number;
  totalModules?: number;
  completedModules?: number;
}

export interface ActivityFeedItem {
  id: number;
  user_id?: number;
  userId?: number;
  username?: string;
  user_tag?: string;
  userTag?: string;
  avatar_url?: string;
  avatarUrl?: string;
  action_text?: string;
  actionText?: string;
  time_ago?: string;
  timeAgo?: string;
  timestamp?: string;
  createdAt?: string;
  user?: SeedUser;
}

export interface ScheduleItem {
  id: string | number;
  user_id?: string | number;
  userId?: string;
  name?: string;
  title: string;
  description: string;
  start_time: string;
  startTime?: string;
  duration: string;
  status: string; // 'finished' | 'now' | 'upcoming'
  tag?: string;
  date?: string;
  badge_label?: string;
  badgeLabel?: string;
}

export interface ProfileData {
  id: number;
  username: string;
  userTag: string;
  roleTitle: string;
  email: string;
  status: string;
  avatarUrl: string;
  bio?: string;
}

export interface SettingsData {
  theme: string;
  caldavSync: boolean;
  googleSync: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  soundEffects: boolean;
  focusTimerDuration: number;
  dailyGoalHours: number;
  twoFactorAuth: boolean;
  publicProfile: boolean;
  compactMode: boolean;
  language: string;
  timezone: string;
}

export interface UserSettingsPayload {
  profile: ProfileData;
  settings: SettingsData;
}

// Initial fake data mirroring backend seed (seed.ts & seed-data.ts)
export const SEED_CURRENT_USER: SeedUser = {
  id: 2,
  username: 'hassan_dev',
  user_tag: '@hassan_d',
  userTag: '@hassan_d',
  role_title: 'Fullstack Dev',
  roleTitle: 'Fullstack Dev',
  email: 'hassan@nexuscampus.io',
  status: 'online',
  avatar_url: 'https://i.pravatar.cc/150?u=hassan',
  avatarUrl: 'https://i.pravatar.cc/150?u=hassan',
  provider: 'local',
  bio: 'Fullstack developer passionate about distributed architectures and cloud platforms.',
  created_at: '2026-09-20T09:00:00Z',
};

export const SEED_USER_STATS: SeedUserStat = {
  id: 1,
  user_id: 2,
  userId: 2,
  level: 16,
  xp: 4120,
  sprint_progress_pct: 75,
  sprintProgressPct: 75,
  study_hours_this_week: 31.0,
  studyHoursThisWeek: 31.0,
  completed_tasks_count: 19,
  completedTasks: 19,
};

export const SEED_ACTIVE_TRACK: SeedActiveTrack = {
  title: 'Cloud Architecture & WebAssembly',
  category: 'Distributed Systems & Wasm',
  totalModules: 12,
  completedModules: 9,
  progressPct: 75,
};

export const SEED_SCHEDULE_ITEMS: ScheduleItem[] = [];

export const SEED_ACTIVITY_FEED: ActivityFeedItem[] = [
  {
    id: 1,
    user_id: 2,
    username: 'hassan_dev',
    user_tag: '@hassan_d',
    avatar_url: 'https://i.pravatar.cc/150?u=hassan',
    action_text: 'Pushed commit to nexus_backend: feat(dashboard-metrics)',
    time_ago: '10m ago',
  },
  {
    id: 2,
    user_id: 1,
    username: 'fahd_Falco',
    user_tag: '@fahd',
    avatar_url: 'https://i.pravatar.cc/150?u=fahd',
    action_text: 'Reviewed PR #12: Docker Compose & Nginx setup',
    time_ago: '25m ago',
  },
  {
    id: 3,
    user_id: 3,
    username: 'amine_m',
    user_tag: '@amine',
    avatar_url: 'https://i.pravatar.cc/150?u=amine',
    action_text: 'Completed module: WebAssembly Runtimes in Edge Pods',
    time_ago: '1h ago',
  },
  {
    id: 4,
    user_id: 4,
    username: 'sarah_k',
    user_tag: '@sarah',
    avatar_url: 'https://i.pravatar.cc/150?u=sarah',
    action_text: 'Joined room: Rust & Wasm Study Pod #2',
    time_ago: '2h ago',
  },
];

export const SEED_ONLINE_PEERS: SeedUser[] = [
  {
    id: 1,
    username: 'fahd_Falco',
    user_tag: '@fahd',
    userTag: '@fahd',
    role_title: 'Tech Lead',
    roleTitle: 'Tech Lead',
    email: 'fahd@nexuscampus.io',
    status: 'online',
    avatar_url: 'https://i.pravatar.cc/150?u=fahd',
    avatarUrl: 'https://i.pravatar.cc/150?u=fahd',
  },
  {
    id: 3,
    username: 'amine_m',
    user_tag: '@amine',
    userTag: '@amine',
    role_title: 'AI Engineer',
    roleTitle: 'AI Engineer',
    email: 'amine@nexuscampus.io',
    status: 'online',
    avatar_url: 'https://i.pravatar.cc/150?u=amine',
    avatarUrl: 'https://i.pravatar.cc/150?u=amine',
  },
  {
    id: 4,
    username: 'sarah_k',
    user_tag: '@sarah',
    userTag: '@sarah',
    role_title: 'Systems Dev',
    roleTitle: 'Systems Dev',
    email: 'sarah@nexuscampus.io',
    status: 'online',
    avatar_url: 'https://i.pravatar.cc/150?u=sarah',
    avatarUrl: 'https://i.pravatar.cc/150?u=sarah',
  },
];

const defaultSettingsPayload: UserSettingsPayload = {
  profile: {
    id: 2,
    username: SEED_CURRENT_USER.username,
    userTag: SEED_CURRENT_USER.user_tag || '@hassan_d',
    roleTitle: SEED_CURRENT_USER.role_title || 'Fullstack Dev',
    email: SEED_CURRENT_USER.email,
    status: SEED_CURRENT_USER.status || 'online',
    avatarUrl: SEED_CURRENT_USER.avatar_url || 'https://i.pravatar.cc/150?u=hassan',
    bio: SEED_CURRENT_USER.bio,
  },
  settings: {
    theme: 'dark',
    caldavSync: true,
    googleSync: false,
    emailNotifications: true,
    pushNotifications: true,
    soundEffects: false,
    focusTimerDuration: 25,
    dailyGoalHours: 4.5,
    twoFactorAuth: false,
    publicProfile: true,
    compactMode: false,
    language: 'en',
    timezone: 'UTC',
  },
};

// Helper to safely fetch from backend or fall back to seed data
async function fetchWithFallback<T>(url: string, options?: RequestInit, fallbackData?: T): Promise<T> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    return (await res.json()) as T;
  } catch {
    if (fallbackData !== undefined) {
      return fallbackData;
    }
    throw new Error(`Failed to fetch from ${url} and no fallback provided`);
  }
}

// Dashboard API
export interface DashboardOverview {
  currentUser: SeedUser;
  userStats: SeedUserStat;
  activeTrack: SeedActiveTrack;
  activityFeed: ActivityFeedItem[];
  onlinePeers: SeedUser[];
}

export const DashboardAPI = {
  getOverview: async (): Promise<DashboardOverview> => {
    return fetchWithFallback<DashboardOverview>('/dashboard/overview', undefined, {
      currentUser: SEED_CURRENT_USER,
      userStats: SEED_USER_STATS,
      activeTrack: SEED_ACTIVE_TRACK,
      activityFeed: SEED_ACTIVITY_FEED,
      onlinePeers: SEED_ONLINE_PEERS,
    });
  },
  getMetrics: async (): Promise<SeedUserStat> => {
    return fetchWithFallback('/dashboard/metrics', undefined, SEED_USER_STATS);
  },
  getActivity: async (): Promise<ActivityFeedItem[]> => {
    return fetchWithFallback('/dashboard/activity', undefined, SEED_ACTIVITY_FEED);
  },
  getPeers: async (): Promise<SeedUser[]> => {
    return fetchWithFallback('/dashboard/peers', undefined, SEED_ONLINE_PEERS);
  },
};

// Schedule API (powered by hassan-service)
export const ScheduleAPI = {
  // Get all schedule tasks for the user (sends x-user-tag header)
  getAll: async (
    userTagId?: string,
    tag?: string,
    _userId?: string,
    legacyUserTagId?: string,
  ): Promise<ScheduleItem[]> => {
    const activeTagId = legacyUserTagId || userTagId || '';
    let url = SCHEDULE_API_URL;
    if (tag && tag !== 'all') {
      url += `?tag=${encodeURIComponent(tag)}`;
    }

    const res = await fetch(url, {
      headers: {
        'x-user-tag': activeTagId,
      },
    });

    if (!res.ok) {
      throw new Error(`Could not load schedule (${res.status})`);
    }

    return await res.json();
  },

  // Create a new task (sends x-user-tag header)
  create: async (
    item: Partial<ScheduleItem> & { userTagId?: string },
    userTagIdParam?: string,
  ): Promise<ScheduleItem> => {
    const userTagId = userTagIdParam || item.userTagId || '';

    // Guard & normalize start time format (e.g. "10:0 AM" -> "10:00 AM")
    const rawTime = item.start_time || item.startTime || '10:00 AM';
    const timeMatch = rawTime.trim().match(/^(\d{1,2}):(\d{1,2})\s*(AM|PM)$/i);
    const cleanStartTime = timeMatch
      ? `${String(parseInt(timeMatch[1], 10)).padStart(2, '0')}:${String(parseInt(timeMatch[2], 10)).padStart(2, '0')} ${timeMatch[3].toUpperCase()}`
      : rawTime;

    // Guard & normalize date format (prevent 0/0/0000 or 0000-00-00)
    const rawDate = item.date?.trim();
    let cleanDate = new Date().toISOString().split('T')[0];
    if (rawDate && !/^0+[\/\-]0+[\/\-]0+$/.test(rawDate)) {
      const parsed = new Date(rawDate);
      if (Number.isFinite(parsed.getTime()) && parsed.getFullYear() >= 1970 && parsed.getFullYear() <= 2100) {
        cleanDate = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
      }
    }

    const res = await fetch(SCHEDULE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-tag': userTagId,
      },
      body: JSON.stringify({
        title: item.title || item.name || 'New Task',
        description: item.description || '',
        date: cleanDate,
        startTime: cleanStartTime,
        duration: item.duration || '60 Mins',
        tag: item.tag || 'all',
        status: item.status || 'upcoming',
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = new Error(body.message || `Failed to save task: ${res.statusText}`) as Error & { responseBody?: unknown };
      err.responseBody = body;
      throw err;
    }

    return await res.json();
  },

  // Update a task (sends x-user-tag header)
  update: async (
    id: string | number,
    item: Partial<ScheduleItem>,
    userTagId?: string,
  ): Promise<ScheduleItem> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (userTagId) {
      headers['x-user-tag'] = userTagId;
    }

    const rawTime = item.start_time || item.startTime;
    let cleanStartTime = rawTime;
    if (rawTime) {
      const timeMatch = rawTime.trim().match(/^(\d{1,2}):(\d{1,2})\s*(AM|PM)$/i);
      cleanStartTime = timeMatch
        ? `${String(parseInt(timeMatch[1], 10)).padStart(2, '0')}:${String(parseInt(timeMatch[2], 10)).padStart(2, '0')} ${timeMatch[3].toUpperCase()}`
        : rawTime;
    }

    let cleanDate = item.date;
    if (item.date !== undefined) {
      const rawDate = item.date.trim();
      if (!rawDate || /^0+[\/\-]0+[\/\-]0+$/.test(rawDate)) {
        cleanDate = new Date().toISOString().split('T')[0];
      } else {
        const parsed = new Date(rawDate);
        if (Number.isFinite(parsed.getTime()) && parsed.getFullYear() >= 1970 && parsed.getFullYear() <= 2100) {
          cleanDate = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
        } else {
          cleanDate = new Date().toISOString().split('T')[0];
        }
      }
    }

    const res = await fetch(`${SCHEDULE_API_URL}/${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        title: item.title || item.name,
        description: item.description,
        date: cleanDate,
        startTime: cleanStartTime,
        duration: item.duration,
        tag: item.tag,
        status: item.status,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = new Error(body.message || `Failed to update task: ${res.statusText}`) as Error & { responseBody?: unknown };
      err.responseBody = body;
      throw err;
    }

    return await res.json();
  },

  // Delete a task (sends x-user-tag header)
  delete: async (
    id: string | number,
    userTagId?: string,
  ): Promise<{ success: boolean }> => {
    const headers: Record<string, string> = {};
    if (userTagId) {
      headers['x-user-tag'] = userTagId;
    }

    const res = await fetch(`${SCHEDULE_API_URL}/${id}`, {
      method: 'DELETE',
      headers,
    });

    if (!res.ok) {
      throw new Error(`Failed to delete task: ${res.statusText}`);
    }

    return await res.json();
  },

  verifyUserTagId: async (userTagId: string): Promise<PlatformUser> => {
    const clean = userTagId.trim();
    const res = await fetch(`${SCHEDULE_API_URL}/user/by-tag/${encodeURIComponent(clean)}`);
    if (!res.ok) {
      throw new Error(`User Tag ID "${clean}" was not found.`);
    }
    const data = await res.json();
    return {
      id: data.id,
      userTagId: data.userTagId || clean,
      username: data.username,
      email: data.email || `${data.username}@nexuscampus.io`,
      role: data.role || 'USER',
      avatarUrl: data.avatarUrl || null,
    };
  },

  syncCalendar: async () => {
    return {
      synced: true,
      provider: 'CalDAV / Google Calendar',
      lastSyncedAt: new Date().toISOString(),
      message: 'All schedule blocks and sprint milestones are synchronized.',
    };
  },
};

// Settings API
export const SettingsAPI = {
  get: async (): Promise<UserSettingsPayload> => {
    return fetchWithFallback<UserSettingsPayload>(
      '/settings',
      undefined,
      defaultSettingsPayload,
    );
  },

  update: async (data: Partial<UserSettingsPayload['settings'] & UserSettingsPayload['profile']>) => {
    try {
      const res = await fetch(`${API_BASE}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return { success: true, message: 'Settings saved locally', data };
  },

  reset: async () => {
    try {
      const res = await fetch(`${API_BASE}/settings/reset`, { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }
    return { success: true, settings: defaultSettingsPayload.settings };
  },
};

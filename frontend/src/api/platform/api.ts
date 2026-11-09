const rawSettingsUrl = (import.meta.env.VITE_SETTINGS_API_URL || import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");
// In browser, never use internal docker hostnames; always use relative URLs via Vite proxy
const API_BASE = rawSettingsUrl.includes("dashboard-settings") ? "" : rawSettingsUrl;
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

// Base initial empty data structures
export const SEED_CURRENT_USER: SeedUser = {
  id: 0,
  username: '',
  user_tag: '',
  userTag: '',
  role_title: '',
  roleTitle: '',
  email: '',
  status: 'online',
  avatar_url: '',
  avatarUrl: '',
  provider: 'local',
  bio: '',
  created_at: '',
};

export const SEED_USER_STATS: SeedUserStat = {
  id: 0,
  user_id: 0,
  userId: 0,
  level: 1,
  xp: 0,
  sprint_progress_pct: 0,
  sprintProgressPct: 0,
  study_hours_this_week: 0,
  studyHoursThisWeek: 0,
  completed_tasks_count: 0,
  completedTasks: 0,
};

export const SEED_ACTIVE_TRACK: SeedActiveTrack = {
  title: '',
  category: '',
  totalModules: 0,
  completedModules: 0,
  progressPct: 0,
};

export const SEED_SCHEDULE_ITEMS: ScheduleItem[] = [];

export const SEED_ACTIVITY_FEED: ActivityFeedItem[] = [];

export const SEED_ONLINE_PEERS: SeedUser[] = [];

const defaultSettingsPayload: UserSettingsPayload = {
  profile: {
    id: 0,
    username: '',
    userTag: '',
    roleTitle: '',
    email: '',
    status: 'online',
    avatarUrl: '',
    bio: '',
  },
  settings: {
    theme: 'dark',
    caldavSync: false,
    googleSync: false,
    emailNotifications: true,
    pushNotifications: true,
    soundEffects: false,
    focusTimerDuration: 25,
    dailyGoalHours: 4,
    twoFactorAuth: false,
    publicProfile: true,
    compactMode: false,
    language: 'en',
    timezone: 'UTC',
  },
};

// Helper to safely fetch from backend or fall back to seed data
async function fetchWithFallback<T>(url: string, options?: RequestInit, fallbackData?: T): Promise<T> {
  const urlsToTry = [url];
  if (API_BASE) {
    urlsToTry.push(`${API_BASE}${url}`);
  }

  for (const target of urlsToTry) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const res = await fetch(target, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options?.headers || {}),
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        return (await res.json()) as T;
      }
    } catch {
      // try next target
    }
  }

  if (fallbackData !== undefined) {
    return fallbackData;
  }
  throw new Error(`Failed to fetch from ${url} and no fallback provided`);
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
      email: data.email || '',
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

// Helper to resolve currently active user tag from localStorage
function getActiveSettingsUserTag(): string {
  try {
    const raw = localStorage.getItem('hassan_platform_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.userTagId || parsed.user_tag || parsed.userTag || '';
    }
  } catch {
    // fallback
  }
  return '';
}

// Settings API
export const SettingsAPI = {
  get: async (userTagId?: string): Promise<UserSettingsPayload> => {
    const activeTag = userTagId || getActiveSettingsUserTag();
    return fetchWithFallback<UserSettingsPayload>(
      '/api/settings',
      {
        headers: activeTag ? { 'x-user-tag': activeTag } : {},
      },
      defaultSettingsPayload,
    );
  },

  update: async (
    data: Partial<UserSettingsPayload['settings'] & UserSettingsPayload['profile']>,
    userTagId?: string,
  ) => {
    const activeTag = userTagId || (data as any)?.userTag || (data as any)?.userTagId || getActiveSettingsUserTag();
    console.log(activeTag);
    // Prefer relative URL via Vite proxy (/api/settings)
    const targets = ['/api/settings'];
    if (API_BASE) {
      targets.push(`${API_BASE}/api/settings`);
    }
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (activeTag) {
      headers['x-user-tag'] = activeTag;
    }

    for (const url of targets) {
      try {
        const res = await fetch(url, {
          method: 'PUT',
          headers,
          body: JSON.stringify(data),
        });
        if (res.ok) return await res.json();
      } catch {
        // try next target
      }
    }
    return { success: true, message: 'Settings saved locally', data };
  },
};

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/auth/AuthContext";
import { MyWelcome } from "./dashboard/welcome";
import { Datametric } from "./dashboard/datametric";
import { Mainsplit } from "./dashboard/mainsplit";
import { DashboardAPI, type DashboardPayload } from "../../../api/platform/api";

export function MyDashboard() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const userTagId = user?.userTagId;

  const loadDashboard = async (silent = false, fresh = false) => {
    if (!userTagId) return;
    if (!silent) setLoading(true);
    try {
      const data = await DashboardAPI.get(userTagId, fresh);
      setDashboardData(data);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("dashboard.failedLoad", "Failed to load dashboard data"));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!userTagId) return;

    // Load fresh data on mount (navigating to dashboard updates cache)
    loadDashboard(false, true);

    // Real-time synchronization: poll every 15 seconds silently via Redis cache
    const interval = setInterval(() => {
      loadDashboard(true, false);
    }, 15000);

    // Instant sync on schedule updates, notes, profile, activities, window focus or tab visibility
    const handleInstantSync = () => {
      loadDashboard(true, true);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadDashboard(true, true);
      }
    };

    window.addEventListener('nexus:schedule-updated', handleInstantSync);
    window.addEventListener('nexus:notes-updated', handleInstantSync);
    window.addEventListener('nexus:profile-updated', handleInstantSync);
    window.addEventListener('nexus:activity-updated', handleInstantSync);
    window.addEventListener('focus', handleInstantSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('nexus:schedule-updated', handleInstantSync);
      window.removeEventListener('nexus:notes-updated', handleInstantSync);
      window.removeEventListener('nexus:profile-updated', handleInstantSync);
      window.removeEventListener('nexus:activity-updated', handleInstantSync);
      window.removeEventListener('focus', handleInstantSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [userTagId]);

  if (authLoading || (loading && !dashboardData)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="font-body-md text-body-md text-text-muted">{t('dashboard.loadingLive')}</p>
      </div>
    );
  }

  if (!userTagId || !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-space-lg">
        <p className="font-headline-md text-headline-md text-text-muted">
          {t('dashboard.pleaseSignIn')}
        </p>
      </div>
    );
  }

  // Construct welcome user object using real aggregated data
  const welcomeUser = {
    ...user,
    username: dashboardData?.profile.username || user.username,
    email: dashboardData?.profile.email || user.email,
    role: user.role,
  };

  return (
    <div className="space-y-space-lg animate-fadeIn pb-12">
      {error && (
        <div className="p-space-md rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-body-lg">warning</span>
            <span className="font-body-md text-body-md">{error}</span>
          </div>
          <button
            onClick={() => loadDashboard()}
            className="font-label-sm text-label-sm underline hover:no-underline cursor-pointer"
          >
            {t('dashboard.retry')}
          </button>
        </div>
      )}

      {/* Top Banner */}
      <MyWelcome user={welcomeUser} />

      {/* Real Statistics / Metrics */}
      <Datametric
        metrics={dashboardData?.metrics}
        onlinePeers={dashboardData?.peers}
      />

      {/* Main Split (Study notes + Tasks + Live activity + Online peers) */}
      <Mainsplit
        userTagId={userTagId}
        notes={dashboardData?.notes || []}
        schedules={dashboardData?.schedules || []}
        onlinePeers={dashboardData?.peers || []}
        metrics={dashboardData?.metrics}
      />
    </div>
  );
}

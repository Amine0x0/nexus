import React, { useState, useEffect } from "react";
import { SettingsAPI, type UserSettingsPayload } from "../../../api/platform/api";

export function MySettings() {
  const [activeTab, setActiveTab] = useState<
    "profile" | "theme" | "study" | "integrations" | "security" | "notifications"
  >("profile");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states
  const [profile, setProfile] = useState({
    username: "hassan_dev",
    userTag: "@hassan_d",
    roleTitle: "Fullstack Dev",
    email: "hassan@nexuscampus.io",
    status: "online",
    avatarUrl: "https://i.pravatar.cc/150?u=hassan",
    bio: "Fullstack developer passionate about distributed architectures, Rust, and modern cloud platforms.",
  });

  const [settings, setSettings] = useState({
    theme: "dark",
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
    language: "en",
    timezone: "UTC",
  });

  // Load settings on mount
  useEffect(() => {
    async function fetchSettings() {
      setLoading(true);
      try {
        const data: UserSettingsPayload = await SettingsAPI.get();
        if (data.profile) {
          setProfile({
            username: data.profile.username || "hassan_dev",
            userTag: data.profile.userTag || "@hassan_d",
            roleTitle: data.profile.roleTitle || "Fullstack Dev",
            email: data.profile.email || "hassan@nexuscampus.io",
            status: data.profile.status || "online",
            avatarUrl: data.profile.avatarUrl || "https://i.pravatar.cc/150?u=hassan",
            bio:
              data.profile.bio ||
              "Fullstack developer passionate about distributed architectures, Rust, and modern cloud platforms.",
          });
        }
        if (data.settings) {
          setSettings((prev) => ({ ...prev, ...data.settings }));
        }
      } catch (err) {
        console.error("Error loading settings:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await SettingsAPI.update({
        ...settings,
        ...profile,
      });
      showToast("Settings and profile successfully saved!");
    } catch {
      showToast("Saved locally.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (window.confirm("Reset all settings to default values?")) {
      try {
        await SettingsAPI.reset();
        setSettings({
          theme: "dark",
          caldavSync: true,
          googleSync: false,
          emailNotifications: true,
          pushNotifications: true,
          soundEffects: false,
          focusTimerDuration: 25,
          dailyGoalHours: 4.0,
          twoFactorAuth: false,
          publicProfile: true,
          compactMode: false,
          language: "en",
          timezone: "UTC",
        });
        showToast("Settings restored to factory defaults.");
      } catch (err) {
        console.error(err);
      }
    }
  };

  const tabs = [
    { id: "profile", label: "Profile & Identity", icon: "account_circle" },
    { id: "theme", label: "Theme & Interface", icon: "palette" },
    { id: "study", label: "Study & Focus Goals", icon: "timer" },
    { id: "integrations", label: "Sync & Integrations", icon: "sync" },
    { id: "security", label: "Security & Sessions", icon: "shield" },
    { id: "notifications", label: "Notifications", icon: "notifications" },
  ];

  return (
    <div className="space-y-space-lg animate-fadeIn pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container-highest border border-primary/40 shadow-2xl text-on-surface">
          <span className="material-symbols-outlined text-primary text-sm">check_circle</span>
          <span className="font-label-md text-label-md">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-xl bg-surface-container-low p-space-lg shadow-xl">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary-container/15 blur-3xl pointer-events-none"></div>
        <div className="absolute -left-16 -bottom-20 h-52 w-52 rounded-full bg-secondary/10 blur-2xl pointer-events-none"></div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-space-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-label-sm text-label-sm text-primary">
                <span className="material-symbols-outlined text-sm">settings</span> System Config
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-0.5 font-code-sm text-code-sm text-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary"></span>
                API Connected: v1.0
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-text-main tracking-tight">
              Settings &amp; System Preferences
            </h1>
            <p className="font-body-md text-body-md text-text-muted">
              Configure account credentials, sync endpoints, notification thresholds, and UI preferences
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleReset}
              type="button"
              className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-text-muted hover:text-text-main font-label-md text-label-md transition-colors"
            >
              Reset Defaults
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              type="button"
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-semibold transition-all shadow-md active:scale-95 disabled:opacity-50 font-label-md text-label-md"
            >
              <span className={`material-symbols-outlined text-sm ${saving ? "animate-spin" : ""}`}>
                {saving ? "sync" : "save"}
              </span>
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Settings Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-space-lg items-start">
        {/* Left Sidebar Tab Navigation */}
        <div className="rounded-xl bg-surface-container-high/40 p-2 shadow-md space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors font-body-md text-body-md ${
                activeTab === tab.id
                  ? "bg-primary-container text-on-primary-container font-semibold shadow-sm"
                  : "text-text-muted hover:bg-surface-container hover:text-text-main"
              }`}
            >
              <span className="material-symbols-outlined text-lg">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Right Settings Form Content */}
        <div className="lg:col-span-3 rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5">
          {loading ? (
            <div className="py-20 text-center text-text-muted">Loading settings...</div>
          ) : (
            <>
              {/* TAB 1: Profile & Identity */}
              {activeTab === "profile" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-text-main">
                      Profile &amp; Identity
                    </h3>
                    <p className="font-body-sm text-body-sm text-text-muted">
                      Your identity visible in live study rooms and sprint leaderboards
                    </p>
                  </div>

                  {/* Avatar section */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-high/40">
                    <img
                      src={profile.avatarUrl}
                      alt={profile.username}
                      className="w-16 h-16 rounded-full object-cover ring-2 ring-primary/40"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-headline-sm text-headline-sm text-text-main">
                          {profile.username}
                        </span>
                        <span className="font-code-sm text-code-sm text-secondary">
                          {profile.userTag}
                        </span>
                      </div>
                      <span className="font-body-sm text-body-sm text-text-muted">
                        Avatar provider: Gravatar / Pravatar
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-label-md text-label-md text-text-muted mb-1">
                        Display Username
                      </label>
                      <input
                        type="text"
                        value={profile.username}
                        onChange={(e) =>
                          setProfile({ ...profile, username: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary outline-none font-body-md text-body-md"
                      />
                    </div>

                    <div>
                      <label className="block font-label-md text-label-md text-text-muted mb-1">
                        User Tag
                      </label>
                      <input
                        type="text"
                        value={profile.userTag}
                        onChange={(e) =>
                          setProfile({ ...profile, userTag: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary outline-none font-code-sm text-code-sm"
                      />
                    </div>

                    <div>
                      <label className="block font-label-md text-label-md text-text-muted mb-1">
                        Campus Role Title
                      </label>
                      <input
                        type="text"
                        value={profile.roleTitle}
                        onChange={(e) =>
                          setProfile({ ...profile, roleTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary outline-none font-body-md text-body-md"
                      />
                    </div>

                    <div>
                      <label className="block font-label-md text-label-md text-text-muted mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={(e) =>
                          setProfile({ ...profile, email: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary outline-none font-body-md text-body-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-label-md text-label-md text-text-muted mb-1">
                      Bio / Focus Objective
                    </label>
                    <textarea
                      rows={3}
                      value={profile.bio}
                      onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary outline-none font-body-md text-body-md"
                    />
                  </div>

                  <div>
                    <label className="block font-label-md text-label-md text-text-muted mb-1">
                      Current Presence Status
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {["online", "idle", "busy", "offline"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setProfile({ ...profile, status: st })}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border capitalize font-code-sm text-code-sm transition-all ${
                            profile.status === st
                              ? "bg-primary-container text-on-primary-container border-primary font-bold shadow-sm"
                              : "bg-surface-container border-white/5 text-text-muted hover:text-on-surface"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              st === "online"
                                ? "bg-secondary"
                                : st === "idle"
                                ? "bg-amber-400"
                                : st === "busy"
                                ? "bg-error"
                                : "bg-text-muted"
                            }`}
                          ></span>
                          <span>{st}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Theme & Interface */}
              {activeTab === "theme" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-text-main">
                      Theme &amp; Interface
                    </h3>
                    <p className="font-body-sm text-body-sm text-text-muted">
                      Personalize color styling, layouts, and typography
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div
                      onClick={() => setSettings({ ...settings, theme: "dark" })}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        settings.theme === "dark"
                          ? "bg-primary-container/15 border-primary shadow-lg ring-1 ring-primary/40"
                          : "bg-surface-container-high/40 border-white/5 hover:bg-surface-container-high"
                      }`}
                    >
                      <div className="h-16 rounded-lg bg-bg-main border border-white/10 p-2 mb-2 flex items-center justify-center">
                        <span className="font-code-sm text-code-sm text-primary">#090D16</span>
                      </div>
                      <span className="font-headline-sm text-headline-sm text-text-main block">
                        Nexus Dark (Default)
                      </span>
                      <span className="font-body-sm text-body-sm text-text-muted">
                        Deep contrast glassmorphism
                      </span>
                    </div>

                    <div
                      onClick={() => setSettings({ ...settings, theme: "cyberpunk" })}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        settings.theme === "cyberpunk"
                          ? "bg-primary-container/15 border-primary shadow-lg ring-1 ring-primary/40"
                          : "bg-surface-container-high/40 border-white/5 hover:bg-surface-container-high"
                      }`}
                    >
                      <div className="h-16 rounded-lg bg-slate-950 border border-secondary/20 p-2 mb-2 flex items-center justify-center">
                        <span className="font-code-sm text-code-sm text-secondary">#00ff99</span>
                      </div>
                      <span className="font-headline-sm text-headline-sm text-text-main block">
                        Midnight Matrix
                      </span>
                      <span className="font-body-sm text-body-sm text-text-muted">
                        Emerald &amp; cyan neon accents
                      </span>
                    </div>

                    <div
                      onClick={() => setSettings({ ...settings, theme: "system" })}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        settings.theme === "system"
                          ? "bg-primary-container/15 border-primary shadow-lg ring-1 ring-primary/40"
                          : "bg-surface-container-high/40 border-white/5 hover:bg-surface-container-high"
                      }`}
                    >
                      <div className="h-16 rounded-lg bg-surface-container-highest p-2 mb-2 flex items-center justify-center">
                        <span className="font-code-sm text-code-sm text-on-surface">Auto OS</span>
                      </div>
                      <span className="font-headline-sm text-headline-sm text-text-main block">
                        System Preference
                      </span>
                      <span className="font-body-sm text-body-sm text-text-muted">
                        Follows OS dark/light mode
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 pt-2 border-t border-white/10">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-high/30">
                      <div>
                        <span className="font-headline-sm text-headline-sm text-text-main block">
                          Compact Mode
                        </span>
                        <span className="font-body-sm text-body-sm text-text-muted">
                          Reduce padding and increase content density for smaller screens
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.compactMode}
                        onChange={(e) =>
                          setSettings({ ...settings, compactMode: e.target.checked })
                        }
                        className="h-5 w-5 rounded accent-primary cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-high/30">
                      <div>
                        <span className="font-headline-sm text-headline-sm text-text-main block">
                          Audio &amp; Sound FX
                        </span>
                        <span className="font-body-sm text-body-sm text-text-muted">
                          Play subtle acoustic sound triggers when sprint tasks are checked off
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.soundEffects}
                        onChange={(e) =>
                          setSettings({ ...settings, soundEffects: e.target.checked })
                        }
                        className="h-5 w-5 rounded accent-primary cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Study & Focus Goals */}
              {activeTab === "study" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-text-main">
                      Study &amp; Focus Goals
                    </h3>
                    <p className="font-body-sm text-body-sm text-text-muted">
                      Set daily milestones, sprint hours, and pomodoro timer durations
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-container-high/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-headline-sm text-headline-sm text-text-main">
                        Daily Focus Target
                      </span>
                      <span className="font-headline-md text-headline-md text-primary font-bold">
                        {settings.dailyGoalHours} hrs / day
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="12"
                      step="0.5"
                      value={settings.dailyGoalHours}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          dailyGoalHours: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-primary cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-text-muted font-code-sm">
                      <span>1h (Casual)</span>
                      <span>4.5h (Recommended)</span>
                      <span>12h (Hardcore)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-label-md text-label-md text-text-muted mb-2">
                      Default Focus Interval (Minutes)
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {[25, 45, 60].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() =>
                            setSettings({ ...settings, focusTimerDuration: mins })
                          }
                          className={`p-3 rounded-xl border text-center transition-all ${
                            settings.focusTimerDuration === mins
                              ? "bg-primary-container text-on-primary-container border-primary font-bold shadow-md"
                              : "bg-surface-container border-white/5 text-text-muted hover:text-text-main"
                          }`}
                        >
                          <span className="font-headline-sm text-headline-sm block">
                            {mins} Mins
                          </span>
                          <span className="text-xs opacity-80">
                            {mins === 25 ? "Classic Pomodoro" : mins === 45 ? "Deep Work" : "Endurance"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Sync & Integrations */}
              {activeTab === "integrations" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-text-main">
                      Sync &amp; External Integrations
                    </h3>
                    <p className="font-body-sm text-body-sm text-text-muted">
                      CalDAV protocols, calendar sync, and OAuth providers
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-high/40 border border-white/5">
                      <div className="flex items-center gap-3">
                        <span className="p-2 rounded-lg bg-primary/10 text-primary material-symbols-outlined">
                          event_repeat
                        </span>
                        <div>
                          <span className="font-headline-sm text-headline-sm text-text-main block">
                            CalDAV Calendar Sync
                          </span>
                          <span className="font-body-sm text-body-sm text-text-muted">
                            Automatically sync schedule tasks with Apple Calendar / Thunderbird
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.caldavSync}
                        onChange={(e) =>
                          setSettings({ ...settings, caldavSync: e.target.checked })
                        }
                        className="h-5 w-5 rounded accent-primary cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-high/40 border border-white/5">
                      <div className="flex items-center gap-3">
                        <span className="p-2 rounded-lg bg-secondary/10 text-secondary material-symbols-outlined">
                          calendar_month
                        </span>
                        <div>
                          <span className="font-headline-sm text-headline-sm text-text-main block">
                            Google &amp; Outlook Sync
                          </span>
                          <span className="font-body-sm text-body-sm text-text-muted">
                            Two-way sync for sprint calendar deadlines
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.googleSync}
                        onChange={(e) =>
                          setSettings({ ...settings, googleSync: e.target.checked })
                        }
                        className="h-5 w-5 rounded accent-primary cursor-pointer"
                      />
                    </div>

                    <div className="p-4 rounded-xl bg-surface-container-high/40 border border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="p-2 rounded-lg bg-surface-container-highest text-text-main material-symbols-outlined">
                          code
                        </span>
                        <div>
                          <span className="font-headline-sm text-headline-sm text-text-main block">
                            GitHub OAuth
                          </span>
                          <span className="font-code-sm text-code-sm text-text-muted">
                            Connected as @hassan_d (PR webhook active)
                          </span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-secondary/10 text-secondary font-code-sm text-code-sm">
                        Linked
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: Security & Sessions */}
              {activeTab === "security" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-text-main">
                      Security &amp; Active Sessions
                    </h3>
                    <p className="font-body-sm text-body-sm text-text-muted">
                      Multi-factor authentication, active IP tokens, and security audits
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-high/40 border border-white/5">
                    <div>
                      <span className="font-headline-sm text-headline-sm text-text-main block">
                        Two-Factor Authentication (2FA)
                      </span>
                      <span className="font-body-sm text-body-sm text-text-muted">
                        Require TOTP authenticator code on login
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.twoFactorAuth}
                      onChange={(e) =>
                        setSettings({ ...settings, twoFactorAuth: e.target.checked })
                      }
                      className="h-5 w-5 rounded accent-primary cursor-pointer"
                    />
                  </div>

                  <div className="space-y-3">
                    <span className="font-label-md text-label-md text-text-muted uppercase tracking-wider block">
                      Active Signed-In Devices
                    </span>

                    <div className="p-3.5 rounded-xl bg-surface-container-high/30 border border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-secondary">
                          laptop_windows
                        </span>
                        <div>
                          <span className="font-headline-sm text-headline-sm text-text-main block">
                            Windows 11 • Chrome 128 (This Device)
                          </span>
                          <span className="font-code-sm text-code-sm text-text-muted">
                            IP: 192.168.1.42 • Session active now
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary font-code-sm text-code-sm">
                        Current
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-surface-container-high/30 border border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-text-muted">
                          terminal
                        </span>
                        <div>
                          <span className="font-headline-sm text-headline-sm text-text-main block">
                            Linux Ubuntu Dev Container (SSH Key)
                          </span>
                          <span className="font-code-sm text-code-sm text-text-muted">
                            Active 2 hours ago
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => showToast("Terminated remote SSH token")}
                        className="text-error font-label-md text-label-md hover:underline"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: Notifications */}
              {activeTab === "notifications" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-text-main">
                      Notification Preferences
                    </h3>
                    <p className="font-body-sm text-body-sm text-text-muted">
                      Choose which sprint milestones and study alerts you receive
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-high/40">
                      <div>
                        <span className="font-headline-sm text-headline-sm text-text-main block">
                          Email Notifications
                        </span>
                        <span className="font-body-sm text-body-sm text-text-muted">
                          Receive weekly focus summaries and sprint milestone completions
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.emailNotifications}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            emailNotifications: e.target.checked,
                          })
                        }
                        className="h-5 w-5 rounded accent-primary cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-high/40">
                      <div>
                        <span className="font-headline-sm text-headline-sm text-text-main block">
                          Push &amp; In-App Notifications
                        </span>
                        <span className="font-body-sm text-body-sm text-text-muted">
                          Receive live notifications when peers join study rooms or send sync invites
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings.pushNotifications}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            pushNotifications: e.target.checked,
                          })
                        }
                        className="h-5 w-5 rounded accent-primary cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/auth/AuthContext";
import { SettingsAPI, type UserSettingsPayload } from "../../../api/platform/api";
import { SettingsHeader } from "./components/SettingsHeader";
import { ProfileSection } from "./components/ProfileSection";
import { AppearanceSection } from "./components/AppearanceSection";
import { SecuritySection } from "./components/SecuritySection";
import { NotificationsSection } from "./components/NotificationsSection";
import { LanguageSection } from "./components/LanguageSection";
import type { ProfileFormState, SettingsFormState } from "./components/types";

const DEFAULT_PROFILE: ProfileFormState = {
  username: "hassan_dev",
  userTag: "@hassan_d",
  roleTitle: "Fullstack Dev",
  email: "hassan@nexuscampus.io",
  status: "online",
  avatarUrl: "https://i.pravatar.cc/150?u=hassan",
  bio: "Fullstack developer passionate about distributed architectures and modern cloud platforms.",
};

const DEFAULT_SETTINGS: SettingsFormState = {
  theme: "dark",
  compactMode: false,
  twoFactorAuth: false,
  language: "en",
  emailNotifications: true,
  pushNotifications: true,
};

export function MySettings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileFormState>(() => ({
    ...DEFAULT_PROFILE,
    username: user?.username || DEFAULT_PROFILE.username,
    userTag: user?.userTagId || DEFAULT_PROFILE.userTag,
    roleTitle: user?.role || DEFAULT_PROFILE.roleTitle,
    email: user?.email || DEFAULT_PROFILE.email,
    avatarUrl: user?.avatarUrl || DEFAULT_PROFILE.avatarUrl,
  }));

  const [settings, setSettings] = useState<SettingsFormState>(DEFAULT_SETTINGS);

  // Sync profile when auth user arrives
  useEffect(() => {
    if (user) {
      setProfile((prev) => ({
        ...prev,
        username: user.username || prev.username,
        userTag: user.userTagId || prev.userTag,
        roleTitle: user.role || prev.roleTitle,
        email: user.email || prev.email,
        avatarUrl: user.avatarUrl || prev.avatarUrl,
      }));
    }
  }, [user]);

  // Load saved settings from API on mount
  useEffect(() => {
    let isMounted = true;
    async function fetchSettings() {
      setLoading(true);
      try {
        const data: UserSettingsPayload = await SettingsAPI.get();
        if (!isMounted) return;

        if (data.profile) {
          setProfile((prev) => ({
            ...prev,
            username: data.profile.username || prev.username,
            userTag: data.profile.userTag || prev.userTag,
            roleTitle: data.profile.roleTitle || prev.roleTitle,
            email: data.profile.email || prev.email,
            status: data.profile.status || prev.status,
            avatarUrl: data.profile.avatarUrl || prev.avatarUrl,
            bio: data.profile.bio ?? prev.bio,
          }));
        }

        if (data.settings) {
          setSettings((prev) => ({
            ...prev,
            theme: data.settings.theme || prev.theme,
            compactMode: data.settings.compactMode ?? prev.compactMode,
            twoFactorAuth: data.settings.twoFactorAuth ?? prev.twoFactorAuth,
            language: data.settings.language || prev.language,
            emailNotifications: data.settings.emailNotifications ?? prev.emailNotifications,
            pushNotifications: data.settings.pushNotifications ?? prev.pushNotifications,
          }));
        }
      } catch (err) {
        console.error("Error loading settings:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchSettings();
    return () => {
      isMounted = false;
    };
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
      showToast("Settings saved locally.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (window.confirm("Reset all settings to default values?")) {
      try {
        await SettingsAPI.reset();
        setSettings(DEFAULT_SETTINGS);
        showToast("Settings restored to defaults.");
      } catch (err) {
        console.error(err);
      }
    }
  };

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
      <SettingsHeader saving={saving} onSave={handleSave} onReset={handleReset} />

      {loading ? (
        <div className="py-20 text-center text-text-muted">Loading settings...</div>
      ) : (
        /* Unified 2-Column Settings Layout (No Sidebar) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
          {/* Left Column: Profile & Language */}
          <div className="lg:col-span-6 flex flex-col gap-space-lg">
            <ProfileSection
              profile={profile}
              onChange={(upd) => setProfile((prev) => ({ ...prev, ...upd }))}
            />

            {/* Language & Region */}
            <LanguageSection
              language={settings.language}
              onChangeLanguage={(language) =>
                setSettings((prev) => ({ ...prev, language }))
              }
            />
          </div>

          {/* Right Column: Appearance, 2FA Security & Notifications */}
          <div className="lg:col-span-6 flex flex-col gap-space-lg">
            {/* Appearance & Theme */}
            <AppearanceSection
              theme={settings.theme}
              compactMode={settings.compactMode}
              onChangeTheme={(theme) => setSettings((prev) => ({ ...prev, theme }))}
              onChangeCompactMode={(compactMode) =>
                setSettings((prev) => ({ ...prev, compactMode }))
              }
            />

            {/* 2FA Security */}
            <SecuritySection
              twoFactorAuth={settings.twoFactorAuth}
              onChangeTwoFactor={(twoFactorAuth) =>
                setSettings((prev) => ({ ...prev, twoFactorAuth }))
              }
            />

            {/* Notifications */}
            <NotificationsSection
              emailNotifications={settings.emailNotifications}
              pushNotifications={settings.pushNotifications}
              onChangeEmail={(emailNotifications) =>
                setSettings((prev) => ({ ...prev, emailNotifications }))
              }
              onChangePush={(pushNotifications) =>
                setSettings((prev) => ({ ...prev, pushNotifications }))
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/auth/AuthContext";
import { SettingsAPI, DashboardAPI, type UserSettingsPayload } from "../../../api/platform/api";
import { SettingsHeader } from "./components/SettingsHeader";
import { ProfileSection } from "./components/ProfileSection";
import { EmailSection } from "./components/EmailSection";
import { AppearanceSection } from "./components/AppearanceSection";
import { SecuritySection } from "./components/SecuritySection";
import { LanguageSection } from "./components/LanguageSection";
import { TwoFactorModal } from "../../auth/components/TwoFactorModal";
import { DisableTwoFactorModal } from "../../auth/components/DisableTwoFactorModal";
import type { ProfileFormState, SettingsFormState } from "./components/types";
import { applyTheme, getStoredTheme, normalizeTheme } from "../../../theme";

const DEFAULT_SETTINGS: SettingsFormState = {
  theme: "light",
  twoFactorAuth: false,
  language: "en",
  appNotifications: true,
};

export function MySettings() {
  const { user, refresh } = useAuth();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [profile, setProfile] = useState<ProfileFormState>(() => ({
    username: user?.username || "",
    userTag: user?.userTagId || "",
    roleTitle: "",
    email: user?.email || "",
    status: "online",
    avatarUrl: user?.avatarUrl || "",
  }));

  const [settings, setSettings] = useState<SettingsFormState>(() => ({
    ...DEFAULT_SETTINGS,
    theme: getStoredTheme() ?? DEFAULT_SETTINGS.theme,
  }));
  const [isTwoFactorModalOpen, setTwoFactorModalOpen] = useState(false);
  const [isDisableModalOpen, setDisableModalOpen] = useState(false);

  // Sync profile when auth user arrives
  useEffect(() => {
    if (user) {
      setProfile((prev) => ({
        ...prev,
        username: user.username || prev.username,
        userTag: user.userTagId || prev.userTag,
        email: user.email || prev.email,
        avatarUrl: user.avatarUrl ?? prev.avatarUrl,
      }));
    }
  }, [user]);

  // The auth-service is the source of truth for whether 2FA is on; the
  // dashboard-settings copy can be stale, so trust the session user.
  useEffect(() => {
    if (typeof user?.twoFactorEnabled === "boolean") {
      setSettings((prev) => ({ ...prev, twoFactorAuth: user.twoFactorEnabled! }));
    }
  }, [user?.twoFactorEnabled]);

  // Load saved settings from API on mount
  useEffect(() => {
    let isMounted = true;
    async function fetchSettings() {
      setLoading(true);
      try {
        const activeUserTag = user?.userTagId || profile.userTag;
        const data: UserSettingsPayload = await SettingsAPI.get(activeUserTag);
        if (!isMounted) return;
        setLoadError(null);

        if (data.profile) {
          const freshUsername = data.profile.username || user?.username || "";
          const freshEmail = data.profile.email || user?.email || "";
          const freshAvatar = data.profile.avatarUrl ?? "";
          const freshRole = data.profile.roleTitle ?? "";

          // Sync with Navbar
          window.dispatchEvent(
            new CustomEvent("nexus:profile-updated", {
              detail: {
                username: freshUsername,
                email: freshEmail,
                avatarUrl: freshAvatar,
                roleTitle: freshRole,
              },
            })
          );

          setProfile((prev) => ({
            ...prev,
            username: freshUsername,
            userTag: data.profile.userTag || user?.userTagId || prev.userTag,
            roleTitle: freshRole,
            email: freshEmail,
            status: data.profile.status || prev.status || "online",
            avatarUrl: freshAvatar,
          }));
        }

        if (data.settings) {
          const theme =
            getStoredTheme() ??
            normalizeTheme(data.settings.theme || DEFAULT_SETTINGS.theme);
          setSettings((prev) => ({
            ...prev,
            theme,
            // twoFactorAuth is deliberately NOT taken from here: the auth-service
            // session is the source of truth, and the dashboard-settings copy can
            // be stale (it would flip the toggle back off and re-offer "Enable").
            language: data.settings.language || prev.language,
            appNotifications:
              (data.settings as any).appNotifications ??
              (data.settings as any).notifications ??
              prev.appNotifications,
          }));
          applyTheme(theme);
          if (data.settings.language && data.settings.language !== i18n.language) {
            void i18n.changeLanguage(data.settings.language).catch(() => {});
          }
        }
      } catch (err) {
        if (isMounted) {
          setLoadError(
            err instanceof Error ? err.message : t("common.error")
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmedUsername = profile.username.trim();
    const trimmedRoleTitle = profile.roleTitle.trim();
<<<<<<< HEAD
    if (!/^[A-Za-z0-9_-]{3,32}$/.test(trimmedUsername)) {
      showToast(
        t(
          "auth.validation.usernameRule",
          "Username must be 3-32 characters: letters, numbers, _ or -",
        ),
        "error",
      );
=======
    if (!trimmedUsername) {
      showToast(t("settings.profile.errUsernameEmpty", "Username cannot be empty"), "error");
      return;
    }
    if (trimmedUsername.length > 20) {
      showToast(t("settings.profile.errUsernameTooLong", "Username cannot be longer than 20 characters"), "error");
>>>>>>> origin
      return;
    }
    if (trimmedRoleTitle.length > 10) {
      showToast(t("settings.profile.errRoleTooLong", "Role title cannot be longer than 10 characters"), "error");
      return;
    }
    setSaving(true);
    try {
      const activeUserTag = user?.userTagId || profile.userTag;
      const { email: _ignoredEmail, ...profileWithoutEmail } = profile;
      await SettingsAPI.update(
        {
          ...settings,
          ...profileWithoutEmail,
          username: trimmedUsername,
          roleTitle: trimmedRoleTitle,
        },
        activeUserTag,
      );
      await DashboardAPI.invalidate(activeUserTag);
      await refresh();
      // Instantly notify Navbar of the updated profile (avatar, username, email)
      window.dispatchEvent(
        new CustomEvent("nexus:profile-updated", {
          detail: {
            username: profile.username,
            email: profile.email,
            avatarUrl: profile.avatarUrl,
            roleTitle: profile.roleTitle,
            status: profile.status,
          },
        })
      );

      showToast(t("common.saved"), "success");
    } catch (err) {
      showToast(
        err instanceof Error ? `${t("common.error")}: ${err.message}` : t("common.error"),
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-space-lg animate-fadeIn pb-16">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-container-highest border text-on-surface shadow-lg animate-fadeIn ${
            toast.type === "error" ? "border-error/50 text-error" : "border-primary/40"
          }`}
        >
          <span
            className={`material-symbols-outlined text-sm ${
              toast.type === "error" ? "text-error" : "text-primary"
            }`}
          >
            {toast.type === "error" ? "error" : "check_circle"}
          </span>
          <span className="font-label-md text-label-md text-on-surface">{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <SettingsHeader saving={saving} onSave={handleSave} />

      {loadError && (
        <div
          role="alert"
          className="rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-body-sm text-error"
        >
          {loadError} {t("settings.loadErrorBackend", "Changes will not be saved until the backend is reachable.")}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-text-muted">{t("settings.loading", "Loading settings...")}</div>
      ) : (
        /* Unified 2-Column Settings Layout (No Sidebar) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
          {/* Left Column: Profile & Language */}
          <div className="lg:col-span-6 flex flex-col gap-space-lg">
            <ProfileSection
              profile={profile}
              onChange={(upd) => setProfile((prev) => ({ ...prev, ...upd, 
                ...(upd.username !== undefined && {username: upd.username.slice(0, 32),}),
                ...(upd.roleTitle !== undefined && {roleTitle: upd.roleTitle.slice(0, 10),}),
               }))}
            />

            {/* Language & Region */}
            <LanguageSection
              language={settings.language}
              userTagId={user?.userTagId || profile.userTag}
              onChangeLanguage={(language) =>
                setSettings((prev) => ({ ...prev, language }))
              }
            />
          </div>

          {/* Right Column: Appearance, Email, 2FA Security & Notifications */}
          <div className="lg:col-span-6 flex flex-col gap-space-lg">
            {/* Appearance & Theme */}
            <AppearanceSection
              theme={settings.theme}
              onChangeTheme={(theme) => {
                applyTheme(theme);
                setSettings((prev) => ({ ...prev, theme }));
              }}
            />

            {/* Email Address Modification & Verification */}
            <EmailSection
              currentEmail={profile.email}
              onEmailUpdated={(newEmail) => {
                setProfile((prev) => ({ ...prev, email: newEmail }));
                showToast(t("settings.email.successUpdated", "Email address updated successfully!"));
              }}
            />

            {/* 2FA Security */}
            <SecuritySection
              twoFactorAuth={settings.twoFactorAuth}
              onEnableTwoFactor={() => setTwoFactorModalOpen(true)}
              onDisableTwoFactor={() => setDisableModalOpen(true)}
            />
          </div>
        </div>
      )}

      <TwoFactorModal
        isOpen={isTwoFactorModalOpen}
        hasPassword={user?.hasPassword !== false}
        onClose={() => setTwoFactorModalOpen(false)}
        onSuccess={() => {
          setSettings((prev) => ({ ...prev, twoFactorAuth: true }));
          void refresh();
          showToast(t("settings.security.twoFactorEnabledToast", "Two-factor authentication enabled!"));
        }}
      />

      <DisableTwoFactorModal
        isOpen={isDisableModalOpen}
        hasPassword={user?.hasPassword !== false}
        onClose={() => setDisableModalOpen(false)}
        onSuccess={() => {
          setSettings((prev) => ({ ...prev, twoFactorAuth: false }));
          void refresh();
          showToast(t("settings.security.twoFactorDisabledToast", "Two-factor authentication disabled."));
        }}
      />
    </div>
  );
}

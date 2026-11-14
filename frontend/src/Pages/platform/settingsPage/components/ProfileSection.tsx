import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ProfileFormState } from "./types";

interface ProfileSectionProps {
  profile: ProfileFormState;
  onChange: (updated: Partial<ProfileFormState>) => void;
}

const STATUS_OPTIONS = [
  { id: "online", label: "Online", color: "bg-[#43b581]" },
  { id: "idle", label: "Idle", color: "bg-[#faa61a]" },
  { id: "busy", label: "Busy", color: "bg-[#f04747]" },
  { id: "offline", label: "Offline", color: "bg-[#747f8d]" },
];

export function ProfileSection({ profile, onChange }: ProfileSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { t } = useTranslation();
  const MAX_USERNAME_LENGTH = 20;
  const MAX_ROLE_LENGTH = 10;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, or WebP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image size must be less than 5MB.");
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== "string") return;

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_DIM = 512;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL("image/jpeg", 0.85);
          onChange({ avatarUrl: compressed });
        } else {
          onChange({ avatarUrl: rawDataUrl });
        }
      };
      img.onerror = () => {
        onChange({ avatarUrl: rawDataUrl });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    onChange({ avatarUrl: "" });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg border border-outline space-y-6">
      <div className="flex items-center gap-2.5 pb-3 border-b border-outline">
        <span className="material-symbols-outlined text-primary text-2xl">account_circle</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            {t("settings.profile.title", "Profile & Identity")}
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            {t("settings.profile.subtitle", "Your personal information, photo, and campus status")}
          </p>
        </div>
      </div>

      {/* Avatar Image Upload Section */}
      <div className="p-4 rounded-xl bg-surface-container-high/40 border border-outline space-y-3">
        <label className="block font-label-md text-label-md text-text-muted">
          {t("settings.profile.changeAvatar", "Profile Photo")}
        </label>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Avatar Preview */}
          <div className="relative group shrink-0">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.username || "Profile"}
                className="w-20 h-20 rounded-full object-cover ring-2 ring-primary/40 bg-surface-container border border-outline"
              />
            ) : (
              <div className="w-20 h-20 rounded-full ring-2 ring-white/10 bg-surface-container-highest flex items-center justify-center text-text-muted border border-outline">
                {profile.username ? (
                  <span className="font-headline-md text-headline-md font-bold uppercase text-primary">
                    {profile.username.charAt(0)}
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-4xl text-text-muted">
                    person
                  </span>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={t("settings.profile.changePhoto", "Change photo")}
              className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white cursor-pointer"
            >
              <span className="material-symbols-outlined text-2xl">photo_camera</span>
            </button>
          </div>

          {/* Action buttons & text */}
          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-semibold text-xs sm:text-sm transition-all border border-outline cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">upload</span>
                {t("settings.profile.upload", "Upload Image")}
              </button>

              {profile.avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-error/20 hover:text-error text-text-muted text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  {t("settings.profile.remove", "Remove Photo")}
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/jpg, image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <p className="font-body-sm text-body-sm text-text-muted text-xs">
              {t("settings.profile.fileTypes", "JPG, PNG, or WebP. Square aspect ratio, max 5MB.")}
            </p>

            {uploadError && (
              <p role="alert" className="text-error text-xs font-medium">
                {uploadError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block font-label-md text-label-md text-text-muted mb-1">
            {t("settings.profile.username", "Display Username")}
          </label>
          <input
            type="text"
            value={profile.username}
            maxLength={MAX_USERNAME_LENGTH}
            onChange={(e) => onChange({ username: e.target.value })}
            placeholder={t("settings.profile.usernamePlaceholder", "Username")}
            className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-outline focus:border-primary focus:outline-none font-body-md text-body-md"
          />
        </div>

        <div>
          <label className="block font-label-md text-label-md text-text-muted mb-1">
            {t("settings.profile.roleTitle", "Role Title")}
          </label>
          <input
            type="text"
            value={profile.roleTitle}
            maxLength={MAX_ROLE_LENGTH}
            onChange={(e) => onChange({ roleTitle: e.target.value })}
            placeholder={t("settings.profile.roleTitlePlaceholder", "Role title")}
            className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-outline focus:border-primary focus:outline-none font-code-sm text-code-sm"
          />
        </div>
      </div>
      {/* Presence Status */}
      <div>
        <label className="block font-label-md text-label-md text-text-muted mb-2">
          {t("settings.profile.status", "Current Presence Status")}
        </label>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((st) => {
            const isSelected = profile.status === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChange({ status: st.id })}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-code-sm text-code-sm transition-all cursor-pointer ${isSelected
                    ? "bg-primary-container text-on-primary-container border-primary font-bold border"
                    : "bg-surface-container border-outline text-text-muted hover:text-on-surface"
                  }`}
              >
                <span className={`h-2 w-2 rounded-full ${st.color}`} />
                <span>{t(`settings.profile.${st.id}`, st.label)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

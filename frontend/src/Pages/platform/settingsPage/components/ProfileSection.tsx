import React, { useRef, useState } from "react";
import type { ProfileFormState } from "./types";

interface ProfileSectionProps {
  profile: ProfileFormState;
  onChange: (updated: Partial<ProfileFormState>) => void;
}

const STATUS_OPTIONS = [
  { id: "online", label: "Online", color: "bg-secondary" },
  { id: "idle", label: "Idle", color: "bg-amber-400" },
  { id: "busy", label: "Busy", color: "bg-error" },
  { id: "offline", label: "Offline", color: "bg-text-muted" },
];

export function ProfileSection({ profile, onChange }: ProfileSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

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
      if (typeof reader.result === "string") {
        onChange({ avatarUrl: reader.result });
      }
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
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-6">
      <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
        <span className="material-symbols-outlined text-primary text-2xl">account_circle</span>
        <div>
          <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
            Profile &amp; Identity
          </h2>
          <p className="font-body-sm text-body-sm text-text-muted">
            Your personal information, photo, and campus status
          </p>
        </div>
      </div>

      {/* Avatar Image Upload Section */}
      <div className="p-4 rounded-xl bg-surface-container-high/40 border border-white/5 space-y-3">
        <label className="block font-label-md text-label-md text-text-muted">
          Profile Photo
        </label>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Avatar Preview */}
          <div className="relative group shrink-0">
            <img
              src={profile.avatarUrl || "https://i.pravatar.cc/150?u=nexus"}
              alt={profile.username}
              className="w-20 h-20 rounded-full object-cover ring-2 ring-primary/40 bg-surface-container shadow-md"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Change photo"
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
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-semibold text-xs sm:text-sm transition-all shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">upload</span>
                Upload Image
              </button>

              {profile.avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-error/20 hover:text-error text-text-muted text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  Remove Photo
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
              JPG, PNG, or WebP. Square aspect ratio, max 5MB.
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
            Display Username
          </label>
          <input
            type="text"
            value={profile.username}
            onChange={(e) => onChange({ username: e.target.value })}
            placeholder="Username"
            className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-body-md text-body-md"
          />
        </div>

        <div>
          <label className="block font-label-md text-label-md text-text-muted mb-1">
            User Tag ID
          </label>
          <input
            type="text"
            value={profile.userTag}
            onChange={(e) => onChange({ userTag: e.target.value })}
            placeholder="@tag or ID"
            className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-code-sm text-code-sm"
          />
        </div>

        <div>
          <label className="block font-label-md text-label-md text-text-muted mb-1">
            Role Title
          </label>
          <input
            type="text"
            value={profile.roleTitle}
            onChange={(e) => onChange({ roleTitle: e.target.value })}
            placeholder="Role title"
            className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-body-md text-body-md"
          />
        </div>

        <div>
          <label className="block font-label-md text-label-md text-text-muted mb-1">
            Email Address
          </label>
          <input
            type="email"
            value={profile.email}
            onChange={(e) => onChange({ email: e.target.value })}
            placeholder="user@nexuscampus.io"
            className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-body-md text-body-md"
          />
        </div>
      </div>

      {/* Bio / Focus Objective */}
      <div>
        <label className="block font-label-md text-label-md text-text-muted mb-1">
          Bio / Objective
        </label>
        <textarea
          rows={3}
          value={profile.bio}
          onChange={(e) => onChange({ bio: e.target.value })}
          placeholder="What are you currently studying or working towards?"
          className="w-full px-3 py-2 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-body-md text-body-md"
        />
      </div>

      {/* Presence Status */}
      <div>
        <label className="block font-label-md text-label-md text-text-muted mb-2">
          Current Presence Status
        </label>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((st) => {
            const isSelected = profile.status === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChange({ status: st.id })}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-code-sm text-code-sm transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary-container text-on-primary-container border-primary font-bold shadow-sm"
                    : "bg-surface-container border-white/5 text-text-muted hover:text-on-surface"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${st.color}`} />
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}


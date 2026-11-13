import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

interface EmailSectionProps {
  currentEmail: string;
  onEmailUpdated: (newEmail: string) => void;
}

export function EmailSection({ currentEmail, onEmailUpdated }: EmailSectionProps) {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for resending verification code
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  const handleStartEditing = () => {
    setIsEditing(true);
    setNewEmail("");
    setCodeSent(false);
    setVerificationCode("");
    setError(null);
    setSuccess(null);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setNewEmail("");
    setCodeSent(false);
    setVerificationCode("");
    setError(null);
    setSuccess(null);
    setCountdown(0);
  };

  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanEmail = newEmail.trim();

    if (!cleanEmail) {
      setError(t("settings.email.errEmpty"));
      return;
    }

    if (!validateEmail(cleanEmail)) {
      setError(t("settings.email.errInvalid"));
      return;
    }

    if (cleanEmail.toLowerCase() === currentEmail?.toLowerCase()) {
      setError(t("settings.email.errSame"));
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // Simulate sending verification code
      await new Promise((resolve) => setTimeout(resolve, 800));
      setCodeSent(true);
      setCountdown(60);
    } catch {
      setError(t("settings.email.errSendFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndConfirm = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = verificationCode.trim();

    if (!cleanCode) {
      setError(t("settings.email.errCodeEmpty"));
      return;
    }

    if (cleanCode.length < 4 || cleanCode.length > 8) {
      setError(t("settings.email.errCodeInvalid"));
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // Simulate code verification
      await new Promise((resolve) => setTimeout(resolve, 900));

      const updated = newEmail.trim();
      onEmailUpdated(updated);
      setSuccess(t("settings.email.successUpdated"));
      setIsEditing(false);
      setCodeSent(false);
      setNewEmail("");
      setVerificationCode("");
    } catch {
      setError(t("settings.email.errVerificationFailed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-surface-container/80 backdrop-blur-md p-space-lg shadow-xl border border-white/5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary text-2xl">mail</span>
          <div>
            <h2 className="font-headline-md text-headline-md text-text-main font-semibold">
              {t("settings.email.title")}
            </h2>
            <p className="font-body-sm text-body-sm text-text-muted">
              {t("settings.email.subtitle")}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-code-sm text-code-sm bg-secondary/15 text-secondary border border-secondary/30">
          <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
          {t("settings.email.verified")}
        </span>
      </div>

      {/* Current Email Display */}
      <div className="p-3.5 rounded-xl bg-surface-container-high/40 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <span className="text-xs font-label-md text-text-muted block">
            {t("settings.email.currentPrimary")}
          </span>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-text-muted text-base">alternate_email</span>
            <span className="font-body-md text-body-md text-text-main font-medium truncate">
              {currentEmail || t("settings.email.noEmailSet")}
            </span>
          </div>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={handleStartEditing}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-primary-container hover:text-on-primary-container text-text-main font-medium text-xs sm:text-sm transition-all border border-white/10 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-base">edit</span>
            {t("settings.email.changeEmail")}
          </button>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-3 rounded-lg bg-error/10 border border-error/20 text-error text-xs flex items-start gap-2 animate-fadeIn">
          <span className="material-symbols-outlined text-base shrink-0 mt-0.5">error</span>
          <span>{error}</span>
        </div>
      )}

      {success && !error && (
        <div className="p-3 rounded-lg bg-secondary/10 border border-secondary/20 text-secondary text-xs flex items-start gap-2 animate-fadeIn">
          <span className="material-symbols-outlined text-base shrink-0 mt-0.5">check_circle</span>
          <span>{success}</span>
        </div>
      )}

      {/* Modify Email Form & Verification Prompt */}
      {isEditing && (
        <div className="p-4 rounded-xl bg-surface-container-high/60 border border-primary/20 space-y-4 animate-fadeIn">
          {!codeSent ? (
            /* Step 1: Input New Email */
            <form onSubmit={handleSendCode} className="space-y-3">
              <label className="block font-label-md text-label-md text-text-main font-medium">
                {t("settings.email.enterNewEmail")}
              </label>

              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-lg">
                  mark_email_unread
                </span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => {
                    setNewEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t("settings.email.placeholder")}
                  disabled={loading}
                  autoFocus
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-body-md text-body-md placeholder:text-text-muted/60"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-highest text-text-muted hover:text-text-main text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  {t("settings.email.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={loading || !newEmail.trim()}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary/90 text-xs sm:text-sm font-semibold transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                      {t("settings.email.sendingCode")}
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-base">send</span>
                      {t("settings.email.sendCode")}
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* Step 2: Verification Code Prompt */
            <form onSubmit={handleVerifyAndConfirm} className="space-y-4">
              <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 space-y-1">
                <div className="flex items-center gap-2 text-primary font-medium text-xs sm:text-sm">
                  <span className="material-symbols-outlined text-base">outgoing_mail</span>
                  <span>{t("settings.email.codeRequired")}</span>
                </div>
                <p className="text-xs text-text-muted">
                  {t("settings.email.codeSentDesc")} <span className="font-semibold text-text-main">{newEmail}</span>. {t("settings.email.enterCodeBelow")}
                </p>
              </div>

              <div>
                <label className="block font-label-md text-label-md text-text-main font-medium mb-1.5">
                  {t("settings.email.verificationCode")}
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-lg">
                    pin
                  </span>
                  <input
                    type="text"
                    value={verificationCode}
                    onChange={(e) => {
                      setVerificationCode(e.target.value.replace(/\s+/g, ""));
                      if (error) setError(null);
                    }}
                    placeholder={t("settings.email.codePlaceholder")}
                    maxLength={8}
                    autoFocus
                    disabled={loading}
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-bg-input text-on-surface border border-white/10 focus:border-primary focus:outline-none font-code-md text-code-md tracking-wider placeholder:text-text-muted/60"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                {/* Resend link / countdown */}
                <div className="text-xs text-text-muted">
                  {countdown > 0 ? (
                    <span className="flex items-center gap-1 text-text-muted">
                      <span className="material-symbols-outlined text-xs">timer</span>
                      {t("settings.email.resendIn")} {countdown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendCode()}
                      disabled={loading}
                      className="text-primary hover:underline font-medium cursor-pointer inline-flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-xs">refresh</span>
                      {t("settings.email.resendCode")}
                    </button>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={loading}
                    className="px-3.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-highest text-text-muted hover:text-text-main text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                  >
                    {t("settings.email.cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !verificationCode.trim()}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary/90 text-xs sm:text-sm font-semibold transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <span className="material-symbols-outlined animate-spin text-base">progress_activity</span>
                        {t("settings.email.verifying")}
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-base">verified</span>
                        {t("settings.email.verifyAndConfirm")}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}


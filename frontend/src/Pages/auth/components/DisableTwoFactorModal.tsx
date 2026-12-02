import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, ShieldOff, AlertCircle } from 'lucide-react';
import { axiosInstance } from '../../../api/auth/axiosInstance';

interface DisableTwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  hasPassword?: boolean;
}

export const DisableTwoFactorModal = ({
  isOpen,
  onClose,
  onSuccess,
  hasPassword = true,
}: DisableTwoFactorModalProps) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleReset = () => {
    setLoading(false);
    setCode('');
    setPassword('');
    setError('');
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await axiosInstance.post('/api/auth/2fa/disable', { code, password });
      onSuccess();
      handleClose();
    } catch (err: any) {
      setError(err.response?.data?.message || t('auth.disable2fa.errDisable', 'Could not disable 2FA. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-outline bg-bg-surface p-6 text-on-surface">
        <div className="flex items-center justify-between border-b border-outline pb-4">
          <div className="flex items-center gap-2">
            <ShieldOff className="text-red-400" size={22} />
            <h3 className="text-lg font-bold text-text-main">{t('auth.disable2fa.title', 'Disable Two-Factor Authentication')}</h3>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg p-1 text-text-muted hover:bg-surface-container-high hover:text-text-main"
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-500/10 p-3 text-xs text-red-400 border border-red-500/20">
            <AlertCircle className="shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col">
          <p className="text-xs text-text-muted leading-relaxed mb-4">
            {t('auth.disable2fa.warningDesc', 'Turning off 2FA makes your account less secure. To confirm this change, enter your account password and a current code from your authenticator app (or one of your backup codes).')}
          </p>

          <label className="block text-left text-xs text-text-muted mb-1 font-medium">
            {t('auth.disable2fa.currentPwdLabel', 'Current password (if your account uses one)')}
          </label>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('auth.disable2fa.pwdPlaceholder', 'Enter current password, or leave empty for OAuth-only')}
            className="w-full h-11 px-3 rounded-xl bg-bg-input text-text-main text-sm outline-none ring-1 ring-outline focus:ring-2 focus:ring-primary-container font-mono"
          />
          <p className="mt-1 text-[10px] text-text-muted">
            {t('auth.twoFactorModal.oauthNote', 'OAuth-only accounts have no password; the server skips this check for them.')}
          </p>

          <label className="block text-left text-xs text-text-muted mt-4 mb-1 font-medium">
            {t('auth.disable2fa.codeLabel', '6-digit code or backup code')}
          </label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.trim())}
            placeholder="000000"
            className="w-full h-11 px-3 rounded-xl bg-bg-input text-text-main text-sm text-center outline-none ring-1 ring-outline focus:ring-2 focus:ring-primary-container font-mono tracking-widest"
          />

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="w-1/2 rounded-xl bg-surface-container-high py-3 text-xs font-semibold text-on-surface hover:bg-surface-bright"
            >
              {t('auth.disable2fa.keepOn', 'Keep 2FA on')}
            </button>
            <button
              type="submit"
              disabled={loading || code.length < 6 || (hasPassword && password.length === 0)}
              className="w-1/2 rounded-xl bg-red-500/90 py-3 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {loading ? t('auth.disable2fa.disabling', 'Disabling...') : t('auth.disable2fa.disableBtn', 'Disable 2FA')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import { useState } from 'react';
import { ScheduleAPI, type PlatformUser } from '../../../api/platform/api';

interface UserTagGateProps {
  title?: string;
  description?: string;
  onAuthenticated: (user: PlatformUser) => void;
}

export function UserTagGate({
  title = 'Schedule & Dashboard Access',
  description = 'Enter your User Tag ID to access your dashboard and schedule. It will be verified against the database via hassan-service.',
  onAuthenticated,
}: UserTagGateProps) {
  const [tagId, setTagId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = tagId.trim();
    if (!cleanTag) return;

    setLoading(true);
    setError(null);

    try {
      const user = await ScheduleAPI.verifyUserTagId(cleanTag);
      localStorage.setItem('hassan_platform_user', JSON.stringify(user));
      window.dispatchEvent(new Event('hassan_user_changed'));
      onAuthenticated(user);
    } catch (err) {
      console.error('Authentication error:', err);
      setError(err instanceof Error ? err.message : 'User not found in database.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] px-4 py-8">
      <div className="w-full max-w-md bg-surface-container/90 backdrop-blur-md rounded-2xl p-space-xl border border-outline-variant/30 shadow-2xl relative overflow-hidden">
        {/* Decorative blur glows */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-2xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-secondary/10 blur-2xl" />

        <div className="relative z-10 flex flex-col items-center text-center gap-space-sm mb-space-lg">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-inner">
            <span className="material-symbols-outlined text-headline-md">badge</span>
          </div>
          <h2 className="font-headline-md text-headline-md text-text-main font-bold tracking-tight">
            {title}
          </h2>
          <p className="font-body-md text-body-md text-text-muted">
            {description}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 space-y-space-md">
          <div className="flex flex-col gap-1.5 text-left">
            <label htmlFor="userTagIdInput" className="font-label-md text-label-md text-text-main font-medium">
              User Tag ID
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-label-lg">
                tag
              </span>
              <input
                id="userTagIdInput"
                type="text"
                value={tagId}
                onChange={(e) => setTagId(e.target.value)}
                placeholder="e.g. 1111111111111111 or amine"
                disabled={loading}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-container-high border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary text-text-main font-code-md text-code-md placeholder:text-text-muted/60 transition-all"
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-error/10 border border-error/20 text-error text-body-sm flex items-start gap-2 animate-fadeIn"
            >
              <span className="material-symbols-outlined text-label-lg shrink-0 mt-0.5">error</span>
              <div className="flex-1 text-left">
                <p className="font-semibold">Verification Failed</p>
                <p className="text-error/90 text-xs mt-0.5">{error}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !tagId.trim()}
            className="w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg font-semibold hover:bg-primary/90 transition-all shadow-md active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined animate-spin text-label-lg">progress_activity</span>
                <span>Checking Database...</span>
              </>
            ) : (
              <>
                <span>Enter Component</span>
                <span className="material-symbols-outlined text-label-lg">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-space-lg pt-space-md border-t border-outline-variant/20 text-xs text-text-muted text-left space-y-1">
          <p className="font-semibold text-text-main/80">Need to seed a user first?</p>
          <code className="block bg-surface-container-lowest/80 p-2 rounded text-[11px] font-code-sm text-text-muted overflow-x-auto select-all">
            curl -X POST &quot;http://localhost:6969/seed&quot; -H &quot;Content-Type: application/json&quot; -d &apos;&#123;&quot;userTagId&quot;: &quot;1111111111111111&quot;, &quot;username&quot;: &quot;amine&quot;&#125;&apos;
          </code>
        </div>
      </div>
    </div>
  );
}


import { useEffect, useState } from 'react';
import { applyTheme, getStoredTheme, type AppTheme } from '../theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<AppTheme>(
    () => getStoredTheme() ?? (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'),
  );
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    const handleThemeChange = (event: Event) => {
      const { theme: updatedTheme } = (event as CustomEvent<{ theme: AppTheme }>).detail;
      setTheme(updatedTheme);
    };

    window.addEventListener('nexus:theme-changed', handleThemeChange);
    return () => window.removeEventListener('nexus:theme-changed', handleThemeChange);
  }, []);

  return (
    <button
      type="button"
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      onClick={() => setTheme(applyTheme(nextTheme))}
      className="flex size-9 items-center justify-center rounded-lg border border-outline text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-main"
    >
      <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
        {theme === 'dark' ? 'light_mode' : 'dark_mode'}
      </span>
    </button>
  );
}

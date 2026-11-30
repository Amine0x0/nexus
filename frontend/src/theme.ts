export type AppTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'nexus.theme';

export function normalizeTheme(theme: unknown): AppTheme {
  return theme === 'dark' ? 'dark' : 'light';
}

export function getStoredTheme(): AppTheme | null {
  try {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return storedTheme === null ? null : normalizeTheme(storedTheme);
  } catch {
    return null;
  }
}

export function applyTheme(theme: unknown, persist = true): AppTheme {
  const normalizedTheme = normalizeTheme(theme);
  document.documentElement.dataset.theme = normalizedTheme;
  document.documentElement.style.colorScheme = normalizedTheme;

  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, normalizedTheme);
    } catch {}
    window.dispatchEvent(new CustomEvent('nexus:theme-changed', { detail: { theme: normalizedTheme } }));
  }

  return normalizedTheme;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { lightTheme, type ThemeDefinition } from './light';
import { darkTheme } from './dark';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'nevatal_theme';

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  theme: ThemeDefinition;
  setPreference: (next: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage restriction
  }
  return 'dark';
}

function applyThemeToDocument(theme: ThemeDefinition) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const c = theme.colors;

  root.dataset.theme = theme.mode;
  root.classList.remove('light', 'dark');
  root.classList.add(theme.mode);
  root.style.colorScheme = theme.mode;

  const vars: Record<string, string> = {
    '--nc-bg-app': c.bgApp,
    '--nc-bg-surface': c.bgSurface,
    '--nc-bg-secondary': c.bgSecondary,
    '--nc-bg-sidebar': c.bgSidebar,
    '--nc-bg-elevated': c.bgElevated,
    '--nc-bg-hover': c.bgHover,
    '--nc-text-primary': c.textPrimary,
    '--nc-text-secondary': c.textSecondary,
    '--nc-text-muted': c.textMuted,
    '--nc-text-inverse': c.textInverse,
    '--nc-border': c.borderDefault,
    '--nc-border-subtle': c.borderSubtle,
    '--nc-border-strong': c.borderStrong,
    '--nc-primary': c.primary,
    '--nc-primary-hover': c.primaryHover,
    '--nc-primary-text': c.primaryText,
    '--nc-selection-bg': c.selectionBg,
    '--nc-selection-text': c.selectionText,
    '--nc-success': c.success,
    '--nc-success-bg': c.successBg,
    '--nc-success-border': c.successBorder,
    '--nc-warning': c.warning,
    '--nc-warning-bg': c.warningBg,
    '--nc-warning-border': c.warningBorder,
    '--nc-danger': c.danger,
    '--nc-danger-bg': c.dangerBg,
    '--nc-danger-border': c.dangerBorder,
    '--nc-info': c.info,
    '--nc-info-bg': c.infoBg,
    '--nc-info-border': c.infoBorder,
    '--nc-shadow-panel': theme.shadows.panel,
    '--nc-shadow-dropdown': theme.shadows.dropdown,
    '--nc-shadow-modal': theme.shadows.modal,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', c.bgApp);
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readStoredPreference());
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => setSystemTheme(mql.matches ? 'light' : 'dark');
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);

  const resolvedTheme: ResolvedTheme = preference === 'system' ? systemTheme : preference;
  const theme = resolvedTheme === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = resolvedTheme === 'dark' ? 'light' : 'dark';
    setPreference(next);
  }, [resolvedTheme, setPreference]);

  const value = useMemo(
    () => ({
      preference,
      resolvedTheme,
      theme,
      setPreference,
      toggleTheme,
    }),
    [preference, resolvedTheme, theme, setPreference, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    // Graceful fallback if rendered in isolated unit tests without ThemeProvider
    return {
      preference: 'dark',
      resolvedTheme: 'dark',
      theme: darkTheme,
      setPreference: () => {},
      toggleTheme: () => {},
    };
  }
  return ctx;
}

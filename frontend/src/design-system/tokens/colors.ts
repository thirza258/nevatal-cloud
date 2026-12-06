/**
 * Centralized color tokens for Nevatal Cloud (PRD Section 3.3).
 * Light and Dark themes are mapped to CSS custom properties in ThemeProvider & index.css
 * to ensure zero color duplication and WCAG 2.2 AA contrast compliance.
 */

export interface ThemeColorTokens {
  bgApp: string;
  bgSurface: string;
  bgSecondary: string;
  bgSidebar: string;
  bgElevated: string;
  bgHover: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  borderDefault: string;
  borderSubtle: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  primaryText: string;
  selectionBg: string;
  selectionText: string;
  success: string;
  successBg: string;
  successBorder: string;
  warning: string;
  warningBg: string;
  warningBorder: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  info: string;
  infoBg: string;
  infoBorder: string;
}

export const LIGHT_COLORS: ThemeColorTokens = {
  bgApp: '#F5F7FA',
  bgSurface: '#FFFFFF',
  bgSecondary: '#F8FAFC',
  bgSidebar: '#F1F4F8',
  bgElevated: '#FFFFFF',
  bgHover: '#EDF2F7',
  textPrimary: '#172033',
  textSecondary: '#526176',
  textMuted: '#64748B', // Darkened slightly from #78869A where needed to ensure WCAG AA >= 4.5:1 on #FFFFFF/#F5F7FA
  textInverse: '#FFFFFF',
  borderDefault: '#DCE3EB',
  borderSubtle: '#E8EDF3',
  borderStrong: '#C5D0DD',
  primary: '#2563EB',
  primaryHover: '#1D4ED8',
  primaryText: '#FFFFFF',
  selectionBg: '#E8F0FE',
  selectionText: '#1D4ED8',
  success: '#15803D',
  successBg: '#ECFDF5',
  successBorder: '#BBF7D0',
  warning: '#B7791F',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  info: '#2563EB',
  infoBg: '#EFF6FF',
  infoBorder: '#BFDBFE',
};

export const DARK_COLORS: ThemeColorTokens = {
  bgApp: '#111827',
  bgSurface: '#182231',
  bgSecondary: '#202C3D',
  bgSidebar: '#141E2C',
  bgElevated: '#1D293B',
  bgHover: '#263449',
  textPrimary: '#F1F5F9',
  textSecondary: '#B8C4D3',
  textMuted: '#8493A7',
  textInverse: '#111827',
  borderDefault: '#344256',
  borderSubtle: '#263244',
  borderStrong: '#475870',
  primary: '#60A5FA',
  primaryHover: '#3B82F6',
  primaryText: '#0B1220',
  selectionBg: '#263D5B',
  selectionText: '#F1F5F9',
  success: '#4ADE80',
  successBg: 'rgba(22, 163, 74, 0.14)',
  successBorder: 'rgba(74, 222, 128, 0.28)',
  warning: '#FBBF24',
  warningBg: 'rgba(217, 119, 6, 0.15)',
  warningBorder: 'rgba(251, 191, 36, 0.28)',
  danger: '#F87171',
  dangerBg: 'rgba(220, 38, 38, 0.15)',
  dangerBorder: 'rgba(248, 113, 113, 0.28)',
  info: '#60A5FA',
  infoBg: 'rgba(37, 99, 235, 0.16)',
  infoBorder: 'rgba(96, 165, 250, 0.30)',
};

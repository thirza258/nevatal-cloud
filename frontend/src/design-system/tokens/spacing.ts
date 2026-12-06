/**
 * Spacing and layout dimension tokens (PRD Section 3.4).
 */

export const SPACING = {
  micro: '4px',
  compact: '8px',
  component: '12px',
  standard: '16px',
  section: '20px',
  panel: '24px',
  pageSection: '32px',
  major: '40px',
} as const;

export const LAYOUT = {
  sidebarExpandedPx: 248,
  sidebarCollapsedPx: 68,
  topNavHeightPx: 60,
  panelRadiusPx: 8,
  inputHeightPx: 40,
  compactInputHeightPx: 34,
  buttonHeightPx: 38,
} as const;

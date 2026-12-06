/**
 * Restrained shadow tokens for enterprise infrastructure console (PRD Section 2.3).
 */

export const SHADOWS = {
  light: {
    panel: '0 1px 2px 0 rgba(23, 32, 51, 0.04)',
    dropdown: '0 8px 24px -4px rgba(23, 32, 51, 0.12), 0 2px 6px -1px rgba(23, 32, 51, 0.06)',
    modal: '0 20px 40px -8px rgba(23, 32, 51, 0.22)',
  },
  dark: {
    panel: '0 1px 2px 0 rgba(0, 0, 0, 0.25)',
    dropdown: '0 10px 28px -4px rgba(0, 0, 0, 0.48)',
    modal: '0 24px 48px -8px rgba(0, 0, 0, 0.65)',
  },
} as const;

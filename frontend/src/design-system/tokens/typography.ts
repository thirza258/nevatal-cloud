/**
 * Typography tokens for Nevatal Cloud (PRD Sections 3.1 & 3.2).
 */

export const FONT_FAMILIES = {
  sans: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
  mono: "'JetBrains Mono', 'Cascadia Code', Consolas, ui-monospace, monospace",
} as const;

export const TYPE_SCALE = {
  pageHeading: { size: '24px', lineHeight: '32px', weight: 650, letterSpacing: '-0.02em' },
  sectionHeading: { size: '18px', lineHeight: '26px', weight: 600, letterSpacing: '-0.015em' },
  subsectionHeading: { size: '15px', lineHeight: '22px', weight: 600, letterSpacing: '-0.01em' },
  panelHeading: { size: '14px', lineHeight: '20px', weight: 600, letterSpacing: '-0.008em' },
  body: { size: '14px', lineHeight: '21px', weight: 400, letterSpacing: '-0.005em' },
  secondary: { size: '13px', lineHeight: '19px', weight: 400 },
  tableContent: { size: '13px', lineHeight: '18px', weight: 400 },
  tableHeader: { size: '11px', lineHeight: '16px', weight: 600, letterSpacing: '0.04em' },
  metadata: { size: '12px', lineHeight: '16px', weight: 400 },
  technical: { size: '12px', lineHeight: '16px', weight: 500 },
  compactLabel: { size: '11px', lineHeight: '14px', weight: 600, letterSpacing: '0.05em' },
} as const;

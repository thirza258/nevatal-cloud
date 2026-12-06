import React from 'react';

export interface ProgressProps {
  value: number;
  max?: number;
  label?: string;
  detail?: string;
  showPercent?: boolean;
  tone?: 'auto' | 'primary' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md';
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  label,
  detail,
  showPercent = true,
  tone = 'auto',
  size = 'md',
}) => {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  let barColor = 'bg-[var(--nc-primary)]';
  if (tone === 'success') barColor = 'bg-[var(--nc-success)]';
  else if (tone === 'warning') barColor = 'bg-[var(--nc-warning)]';
  else if (tone === 'danger') barColor = 'bg-[var(--nc-danger)]';
  else if (tone === 'auto') {
    if (percent >= 90) barColor = 'bg-[var(--nc-danger)]';
    else if (percent >= 75) barColor = 'bg-[var(--nc-warning)]';
  }

  const heightClass = size === 'sm' ? 'h-1.5' : 'h-2';

  return (
    <div className="space-y-1.5">
      {(label || detail || showPercent) && (
        <div className="flex items-center justify-between gap-2 text-[12px]">
          {label && <span className="font-medium text-[var(--nc-text-secondary)]">{label}</span>}
          <span className="font-mono text-[12px] text-[var(--nc-text-muted)] nc-tabular ml-auto">
            {detail}
            {showPercent && (
              <span className={detail ? 'ml-1.5' : ''}>({percent}%)</span>
            )}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className={`${heightClass} w-full bg-[var(--nc-bg-secondary)] border border-[var(--nc-border-subtle)] rounded-full overflow-hidden`}
      >
        <div
          className={`h-full ${barColor} transition-all duration-300 rounded-full`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};

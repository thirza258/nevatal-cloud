import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  trend?: string;
  trendPositive?: boolean;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtext,
  icon,
  trend,
  trendPositive,
}) => {
  return (
    <div
      className="bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] rounded-[8px] p-4 transition-colors"
      style={{ boxShadow: 'var(--nc-shadow-panel)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--nc-text-muted)]">
          {title}
        </span>
        <div className="text-[var(--nc-text-muted)] flex-shrink-0">{icon}</div>
      </div>
      <div className="mt-2.5 flex items-baseline gap-2 nc-tabular">
        <span className="text-[22px] leading-[28px] font-semibold text-[var(--nc-text-primary)] tracking-tight">
          {value}
        </span>
        {trend && (
          <span
            className={`text-[11px] font-mono font-medium ${
              trendPositive ? 'text-[var(--nc-success)]' : 'text-[var(--nc-text-muted)]'
            }`}
          >
            {trend}
          </span>
        )}
      </div>
      {subtext && (
        <p className="text-[12px] text-[var(--nc-text-muted)] mt-1 leading-snug">{subtext}</p>
      )}
    </div>
  );
};

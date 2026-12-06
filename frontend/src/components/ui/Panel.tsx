import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface PanelProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Panel: React.FC<PanelProps> = ({ children, className = '', padding = 'md' }) => {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-3.5'
        : padding === 'lg'
          ? 'p-6'
          : 'p-5';
  return (
    <section
      className={`bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] rounded-[8px] ${padClass} ${className}`}
      style={{ boxShadow: 'var(--nc-shadow-panel)' }}
    >
      {children}
    </section>
  );
};

export interface PanelHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
  className = '',
}) => (
  <div
    className={`px-5 py-3.5 border-b border-[var(--nc-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${className}`}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      {icon && <span className="text-[var(--nc-text-muted)] flex-shrink-0">{icon}</span>}
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold text-[var(--nc-text-primary)] tracking-tight truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-[12px] text-[var(--nc-text-muted)] mt-0.5 truncate">{subtitle}</p>
        )}
      </div>
    </div>
    {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
  </div>
);

export interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  backAction?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  badge,
  actions,
  backAction,
}) => (
  <div className="pb-5 border-b border-[var(--nc-border)] space-y-2">
    {backAction && <div>{backAction}</div>}
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[24px] leading-[32px] font-semibold text-[var(--nc-text-primary)] tracking-[-0.02em]">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-[13px] text-[var(--nc-text-secondary)] mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  </div>
);

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="py-12 px-6 text-center space-y-2.5">
    {icon && <div className="flex justify-center text-[var(--nc-text-muted)]">{icon}</div>}
    <h3 className="text-[14px] font-semibold text-[var(--nc-text-primary)]">{title}</h3>
    {description && (
      <p className="text-[13px] text-[var(--nc-text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
    )}
    {action && <div className="pt-2">{action}</div>}
  </div>
);

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Failed to load data',
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="p-6 rounded-[8px] border border-[var(--nc-danger-border)] bg-[var(--nc-danger-bg)] text-center space-y-2.5"
  >
    <AlertTriangle className="w-6 h-6 text-[var(--nc-danger)] mx-auto" />
    <h3 className="text-[14px] font-semibold text-[var(--nc-text-primary)]">{title}</h3>
    <p className="text-[13px] text-[var(--nc-text-secondary)] max-w-md mx-auto">{message}</p>
    {onRetry && (
      <div className="pt-1">
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Retry
        </Button>
      </div>
    )}
  </div>
);

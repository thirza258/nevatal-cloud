import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  PauseCircle,
  XCircle,
  Activity,
} from 'lucide-react';
import { InstanceStatus } from '../../types';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  mono?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--nc-bg-secondary)] text-[var(--nc-text-secondary)] border-[var(--nc-border)]',
  info: 'bg-[var(--nc-info-bg)] text-[var(--nc-info)] border-[var(--nc-info-border)]',
  success:
    'bg-[var(--nc-success-bg)] text-[var(--nc-success)] border-[var(--nc-success-border)]',
  warning:
    'bg-[var(--nc-warning-bg)] text-[var(--nc-warning)] border-[var(--nc-warning-border)]',
  danger: 'bg-[var(--nc-danger-bg)] text-[var(--nc-danger)] border-[var(--nc-danger-border)]',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  size = 'md',
  mono = false,
  className = '',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[12px]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border font-medium whitespace-nowrap ${
        mono ? 'font-mono' : ''
      } ${TONE_CLASSES[tone]} ${sizeClasses} ${className}`}
    >
      {children}
    </span>
  );
};

interface StatusBadgeProps {
  status: InstanceStatus | string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const normalized = (status || 'unknown').toLowerCase();

  let tone: BadgeTone = 'neutral';
  let Icon: React.ComponentType<{ className?: string }> | null = null;
  let spin = false;
  let dotColor = 'bg-[var(--nc-text-muted)]';

  switch (normalized) {
    case 'running':
    case 'online':
    case 'healthy':
    case 'success':
    case 'completed':
    case 'active':
    case 'connected':
    case 'resolved':
    case 'passed':
    case 'ready':
      tone = 'success';
      Icon = CheckCircle2;
      dotColor = 'bg-[var(--nc-success)]';
      break;
    case 'provisioning':
    case 'starting':
    case 'restarting':
    case 'in_progress':
    case 'building':
    case 'deploying':
    case 'validating':
      tone = 'info';
      Icon = Loader2;
      spin = true;
      dotColor = 'bg-[var(--nc-info)]';
      break;
    case 'queued':
    case 'pending':
    case 'awaiting_approval':
    case 'warning':
    case 'degraded':
    case 'stopping':
    case 'deleting':
      tone = 'warning';
      Icon = normalized === 'warning' || normalized === 'degraded' ? AlertTriangle : Clock;
      dotColor = 'bg-[var(--nc-warning)]';
      break;
    case 'stopped':
    case 'deleted':
    case 'disconnected':
    case 'cancelled':
      tone = 'neutral';
      Icon = PauseCircle;
      dotColor = 'bg-[var(--nc-text-muted)]';
      break;
    case 'failed':
    case 'suspended':
    case 'failure':
    case 'offline':
    case 'error':
    case 'critical':
    case 'rejected':
    case 'expired':
      tone = 'danger';
      Icon = XCircle;
      dotColor = 'bg-[var(--nc-danger)]';
      break;
    default:
      tone = 'neutral';
      Icon = Activity;
  }

  const label = normalized.replace(/_/g, ' ');

  return (
    <Badge tone={tone} size={size} mono>
      {Icon ? (
        <Icon
          className={`w-3 h-3 flex-shrink-0 ${spin ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
      ) : (
        <span className={`inline-block rounded-full w-1.5 h-1.5 ${dotColor}`} aria-hidden="true" />
      )}
      <span className="capitalize">{label}</span>
    </Badge>
  );
};

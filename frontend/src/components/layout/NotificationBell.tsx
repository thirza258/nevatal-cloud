import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, CheckCheck, ChevronRight, Info, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { NotificationItem, NotificationList } from '../../types';
import { errorMessage, formatRelative } from '../../pages/operations/utils';

interface NotificationBellProps {
  onNavigate: (path: string) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ onNavigate }) => {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(async () => {
    try {
      const res = await apiRequest<{ unread_count: number }>('/notifications/unread-count');
      setUnread(res.unread_count || 0);
    } catch {
      // Notifications are non-critical; keep last known count.
    }
  }, []);

  useEffect(() => {
    refreshCount();
    const interval = window.setInterval(refreshCount, 30000);
    return () => window.clearInterval(interval);
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<NotificationList>('/notifications?limit=30');
      setNotifications(res.notifications || []);
      setUnread(res.unread_count || 0);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void load();
  };

  const markRead = async (notification: NotificationItem) => {
    if (!notification.read_at) {
      try {
        await apiRequest(`/notifications/${notification.id}/read`, { method: 'POST' });
        setNotifications((items) =>
          items.map((item) =>
            item.id === notification.id ? { ...item, read_at: new Date().toISOString() } : item
          )
        );
        setUnread((count) => Math.max(0, count - 1));
      } catch {
        // Navigation is still useful if marking read fails.
      }
    }
    if (notification.action_url) {
      setOpen(false);
      onNavigate(notification.action_url);
    }
  };

  const markAll = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'POST' });
      setNotifications((items) =>
        items.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() }))
      );
      setUnread(0);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const severityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertTriangle className="w-3.5 h-3.5 text-[var(--nc-danger)]" />;
      case 'warning':
        return <AlertTriangle className="w-3.5 h-3.5 text-[var(--nc-warning)]" />;
      default:
        return <Info className="w-3.5 h-3.5 text-[var(--nc-info)]" />;
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={toggle}
        className="relative h-[34px] w-[34px] inline-flex items-center justify-center rounded-[6px] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] border border-transparent hover:border-[var(--nc-border)] transition-colors cursor-pointer"
        title="Notifications"
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--nc-danger)] text-white text-[9px] font-mono font-semibold flex items-center justify-center border border-[var(--nc-bg-surface)] nc-tabular">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[8px] border border-[var(--nc-border)] bg-[var(--nc-bg-surface)] z-50 overflow-hidden"
          style={{ boxShadow: 'var(--nc-shadow-dropdown)' }}
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--nc-border-subtle)] bg-[var(--nc-bg-secondary)] flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold text-[var(--nc-text-primary)]">
                Notifications
              </div>
              <div className="text-[11px] font-mono text-[var(--nc-text-muted)] nc-tabular">
                {unread} unread
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="p-1.5 rounded-[6px] bg-[var(--nc-bg-surface)] hover:bg-[var(--nc-bg-hover)] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] border border-[var(--nc-border)] disabled:opacity-50 cursor-pointer"
                title="Refresh notifications"
                aria-label="Refresh notifications"
              >
                <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={markAll}
                disabled={unread === 0}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[var(--nc-bg-surface)] hover:bg-[var(--nc-bg-hover)] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] border border-[var(--nc-border)] text-[11px] disabled:opacity-40 cursor-pointer"
                title="Mark all as read"
              >
                <CheckCheck className="w-3 h-3" />
                Read all
              </button>
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2 border-b border-[var(--nc-danger-border)] bg-[var(--nc-danger-bg)] text-[11px] text-[var(--nc-danger)]">
              {error}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--nc-border-subtle)]">
            {loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-[var(--nc-text-muted)] flex items-center justify-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Loading notifications…
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-[var(--nc-text-muted)]">
                <Bell className="w-6 h-6 mx-auto mb-2 opacity-40" />
                No notifications yet.
              </div>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => markRead(notification)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors hover:bg-[var(--nc-bg-hover)] cursor-pointer ${
                    notification.read_at ? 'opacity-65' : 'bg-[var(--nc-selection-bg)]/20'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex-shrink-0">{severityIcon(notification.severity)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[var(--nc-text-primary)] truncate">
                          {notification.title}
                        </span>
                        {!notification.read_at && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--nc-primary)] flex-shrink-0" />
                        )}
                      </div>
                      {notification.message && (
                        <p className="text-[11px] text-[var(--nc-text-secondary)] mt-0.5 line-clamp-2">
                          {notification.message}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-1 text-[10px] font-mono text-[var(--nc-text-muted)]">
                        <span>{formatRelative(notification.created_at)}</span>
                        {notification.action_url && (
                          <span className="inline-flex items-center gap-0.5 text-[var(--nc-primary)]">
                            Open <ChevronRight className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="px-3.5 py-2 border-t border-[var(--nc-border-subtle)] bg-[var(--nc-bg-secondary)]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('/dashboard/operations?tab=checks');
              }}
              className="w-full text-center text-[11px] font-medium text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] cursor-pointer"
            >
              Open operations center
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

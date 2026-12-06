import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastTone = 'success' | 'warning' | 'error' | 'info';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  message?: string;
  persistent?: boolean;
}

interface ToastContextValue {
  toasts: ToastItem[];
  notify: (toast: Omit<ToastItem, 'id'>) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TONE_META: Record<
  ToastTone,
  { icon: React.ComponentType<{ className?: string }>; classes: string; iconClass: string }
> = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[var(--nc-success-border)] bg-[var(--nc-bg-surface)]',
    iconClass: 'text-[var(--nc-success)]',
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-[var(--nc-warning-border)] bg-[var(--nc-bg-surface)]',
    iconClass: 'text-[var(--nc-warning)]',
  },
  error: {
    icon: XCircle,
    classes: 'border-[var(--nc-danger-border)] bg-[var(--nc-bg-surface)]',
    iconClass: 'text-[var(--nc-danger)]',
  },
  info: {
    icon: Info,
    classes: 'border-[var(--nc-info-border)] bg-[var(--nc-bg-surface)]',
    iconClass: 'text-[var(--nc-info)]',
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { ...toast, id }]);
      if (!toast.persistent) {
        window.setTimeout(() => {
          dismiss(id);
        }, 5000);
      }
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toasts, notify, dismiss }}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
        >
          {toasts.map((item) => {
            const meta = TONE_META[item.tone];
            const Icon = meta.icon;
            return (
              <div
                key={item.id}
                role={item.tone === 'error' ? 'alert' : 'status'}
                className={`pointer-events-auto rounded-[8px] border p-3.5 flex items-start gap-2.5 text-[13px] text-[var(--nc-text-primary)] ${meta.classes}`}
                style={{ boxShadow: 'var(--nc-shadow-dropdown)' }}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${meta.iconClass}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold leading-snug">{item.title}</div>
                  {item.message && (
                    <div className="text-[12px] text-[var(--nc-text-secondary)] mt-0.5 leading-snug">
                      {item.message}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="p-0.5 rounded text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toasts: [],
      notify: () => '',
      dismiss: () => {},
    };
  }
  return ctx;
}

export interface AlertBannerProps {
  tone: ToastTone;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({
  tone,
  title,
  children,
  action,
  onDismiss,
  className = '',
}) => {
  const meta = TONE_META[tone];
  const Icon = meta.icon;

  const bgClasses: Record<ToastTone, string> = {
    success: 'bg-[var(--nc-success-bg)] border-[var(--nc-success-border)]',
    warning: 'bg-[var(--nc-warning-bg)] border-[var(--nc-warning-border)]',
    error: 'bg-[var(--nc-danger-bg)] border-[var(--nc-danger-border)]',
    info: 'bg-[var(--nc-info-bg)] border-[var(--nc-info-border)]',
  };

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-[8px] border p-3.5 flex items-start gap-3 text-[13px] text-[var(--nc-text-primary)] ${bgClasses[tone]} ${className}`}
    >
      <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${meta.iconClass}`} />
      <div className="flex-1 min-w-0">
        {title && <div className="font-semibold mb-0.5">{title}</div>}
        <div className="text-[13px] text-[var(--nc-text-secondary)] leading-relaxed">{children}</div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="p-0.5 rounded text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

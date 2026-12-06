import React, { useEffect, useId } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
}

const WIDTH_MAP: Record<NonNullable<DialogProps['maxWidth']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
};

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'md',
}) => {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`relative w-full ${WIDTH_MAP[maxWidth]} bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] rounded-[10px] text-[var(--nc-text-primary)] overflow-hidden`}
        style={{ boxShadow: 'var(--nc-shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--nc-border-subtle)]">
          <div className="min-w-0">
            <h3
              id={titleId}
              className="text-[15px] font-semibold text-[var(--nc-text-primary)] tracking-tight"
            >
              {title}
            </h3>
            {description && (
              <p
                id={descId}
                className="text-[13px] text-[var(--nc-text-secondary)] mt-1 leading-relaxed"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-[6px] text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-[var(--nc-border-subtle)] bg-[var(--nc-bg-secondary)] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'destructive' | 'primary';
  /** Optional typed confirmation string (e.g. instance name) */
  requireTypedText?: string;
  typedHint?: string;
  loading?: boolean;
  error?: string | null;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'destructive',
  requireTypedText,
  typedHint,
  loading = false,
  error = null,
}) => {
  const [typed, setTyped] = React.useState('');

  React.useEffect(() => {
    if (isOpen) setTyped('');
  }, [isOpen]);

  const canConfirm = !loading && (!requireTypedText || typed === requireTypedText);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={title}
      maxWidth="md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'primary'}
            size="sm"
            loading={loading}
            disabled={!canConfirm}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div
          className={`p-3.5 rounded-[8px] border text-[13px] flex items-start gap-3 ${
            variant === 'destructive'
              ? 'bg-[var(--nc-danger-bg)] border-[var(--nc-danger-border)] text-[var(--nc-text-primary)]'
              : 'bg-[var(--nc-info-bg)] border-[var(--nc-info-border)] text-[var(--nc-text-primary)]'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
              variant === 'destructive' ? 'text-[var(--nc-danger)]' : 'text-[var(--nc-info)]'
            }`}
          />
          <p className="leading-relaxed text-[var(--nc-text-secondary)]">{description}</p>
        </div>

        {requireTypedText && (
          <div className="space-y-1.5">
            <label className="block text-[12px] font-medium text-[var(--nc-text-secondary)]">
              {typedHint || (
                <>
                  Type <code className="font-mono text-[var(--nc-text-primary)]">{requireTypedText}</code> to confirm
                </>
              )}
            </label>
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requireTypedText}
              autoComplete="off"
              className="w-full h-[38px] px-3 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-[13px] font-mono text-[var(--nc-text-primary)] focus:outline-none focus:border-[var(--nc-danger)]"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="text-[12px] text-[var(--nc-danger)]">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
};

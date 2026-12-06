import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'ghost';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--nc-primary)] text-[var(--nc-primary-text)] hover:bg-[var(--nc-primary-hover)] border border-transparent shadow-xs',
  secondary:
    'bg-[var(--nc-bg-surface)] text-[var(--nc-text-primary)] border border-[var(--nc-border)] hover:bg-[var(--nc-bg-hover)] hover:border-[var(--nc-border-strong)]',
  tertiary:
    'bg-[var(--nc-bg-secondary)] text-[var(--nc-text-secondary)] border border-[var(--nc-border-subtle)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)]',
  destructive:
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent shadow-xs',
  ghost:
    'bg-transparent text-[var(--nc-text-secondary)] border border-transparent hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-[12px] gap-1.5 rounded-[6px]',
  sm: 'h-[34px] px-3 text-[13px] gap-1.5 rounded-[6px]',
  md: 'h-[38px] px-4 text-[13px] gap-2 rounded-[8px]',
  lg: 'h-10 px-5 text-[14px] gap-2 rounded-[8px]',
  icon: 'h-[34px] w-[34px] p-0 justify-center rounded-[6px]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      className = '',
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...rest}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="flex-shrink-0 inline-flex items-center">{leftIcon}</span>
        )}
        {children}
        {!loading && rightIcon && (
          <span className="flex-shrink-0 inline-flex items-center">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

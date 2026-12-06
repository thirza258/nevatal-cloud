import React, { useId } from 'react';

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  required?: boolean;
  helperText?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required,
  helperText,
  error,
  children,
  className = '',
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-[13px] font-medium text-[var(--nc-text-primary)]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[var(--nc-danger)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-[12px] text-[var(--nc-danger)] leading-snug">
          {error}
        </p>
      ) : (
        helperText && (
          <p className="text-[12px] text-[var(--nc-text-muted)] leading-snug">{helperText}</p>
        )
      )}
    </div>
  );
};

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  helperText?: string;
  error?: string | null;
  inputSize?: 'compact' | 'default';
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  monospace?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      required,
      inputSize = 'default',
      leftAddon,
      rightAddon,
      monospace = false,
      id,
      className = '',
      disabled,
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const heightClass = inputSize === 'compact' ? 'h-[34px] text-[13px]' : 'h-[40px] text-[14px]';

    const control = (
      <div className="relative flex items-center">
        {leftAddon && (
          <span className="absolute left-3 text-[var(--nc-text-muted)] pointer-events-none flex items-center">
            {leftAddon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? 'true' : undefined}
          className={`w-full ${heightClass} rounded-[8px] bg-[var(--nc-bg-surface)] text-[var(--nc-text-primary)] placeholder:text-[var(--nc-text-muted)] border transition-colors focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed ${
            error
              ? 'border-[var(--nc-danger)] focus:ring-2 focus:ring-[var(--nc-danger-bg)]'
              : 'border-[var(--nc-border)] focus:border-[var(--nc-primary)] focus:ring-2 focus:ring-[var(--nc-selection-bg)]'
          } ${leftAddon ? 'pl-9' : 'px-3'} ${rightAddon ? 'pr-9' : 'pr-3'} ${
            monospace ? 'font-mono text-[12px]' : ''
          } ${className}`}
          {...rest}
        />
        {rightAddon && (
          <span className="absolute right-2.5 text-[var(--nc-text-muted)] flex items-center">
            {rightAddon}
          </span>
        )}
      </div>
    );

    if (!label && !helperText && !error) return control;

    return (
      <FormField
        label={label}
        htmlFor={inputId}
        required={required}
        helperText={helperText}
        error={error}
      >
        {control}
      </FormField>
    );
  }
);

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string | null;
  monospace?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, required, monospace = false, id, className = '', ...rest }, ref) => {
    const generatedId = useId();
    const textareaId = id || generatedId;

    const control = (
      <textarea
        ref={ref}
        id={textareaId}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        className={`w-full rounded-[8px] bg-[var(--nc-bg-surface)] text-[var(--nc-text-primary)] placeholder:text-[var(--nc-text-muted)] border px-3 py-2.5 text-[13px] transition-colors focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed ${
          error
            ? 'border-[var(--nc-danger)] focus:ring-2 focus:ring-[var(--nc-danger-bg)]'
            : 'border-[var(--nc-border)] focus:border-[var(--nc-primary)] focus:ring-2 focus:ring-[var(--nc-selection-bg)]'
        } ${monospace ? 'font-mono text-[12px]' : ''} ${className}`}
        {...rest}
      />
    );

    if (!label && !helperText && !error) return control;

    return (
      <FormField
        label={label}
        htmlFor={textareaId}
        required={required}
        helperText={helperText}
        error={error}
      >
        {control}
      </FormField>
    );
  }
);

Textarea.displayName = 'Textarea';

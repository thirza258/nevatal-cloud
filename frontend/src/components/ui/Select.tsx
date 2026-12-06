import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { FormField } from './Input';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  helperText?: string;
  error?: string | null;
  selectSize?: 'compact' | 'default';
  options?: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      helperText,
      error,
      required,
      selectSize = 'default',
      options,
      children,
      id,
      className = '',
      ...rest
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const heightClass = selectSize === 'compact' ? 'h-[34px] text-[13px]' : 'h-[40px] text-[14px]';

    const control = (
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          className={`w-full appearance-none ${heightClass} rounded-[8px] bg-[var(--nc-bg-surface)] text-[var(--nc-text-primary)] border pl-3 pr-8 transition-colors focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed ${
            error
              ? 'border-[var(--nc-danger)] focus:ring-2 focus:ring-[var(--nc-danger-bg)]'
              : 'border-[var(--nc-border)] focus:border-[var(--nc-primary)] focus:ring-2 focus:ring-[var(--nc-selection-bg)]'
          } ${className}`}
          {...rest}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="w-4 h-4 text-[var(--nc-text-muted)] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    );

    if (!label && !helperText && !error) return control;

    return (
      <FormField
        label={label}
        htmlFor={selectId}
        required={required}
        helperText={helperText}
        error={error}
      >
        {control}
      </FormField>
    );
  }
);

Select.displayName = 'Select';

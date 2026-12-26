import { forwardRef } from 'react';
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import clsx from 'clsx';
import { AlertCircle, ChevronDown } from 'lucide-react';

export function fieldClasses(error?: boolean, className?: string): string {
  return clsx('field-input', error && 'field-input-error', className);
}

interface FormFieldProps {
  label: ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  optional?: boolean;
  optionalLabel?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  optional,
  optionalLabel,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={clsx('min-w-0', className)}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required && <span className="ml-0.5 text-red-500" aria-hidden="true"> *</span>}
        {optional && optionalLabel && (
          <span className="ml-2 text-xs font-normal text-muted">({optionalLabel})</span>
        )}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>}
      {error && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-relaxed text-red-600" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { error, className, ...rest },
  ref,
) {
  return <input ref={ref} className={fieldClasses(error, className)} {...rest} />;
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { error, className, children, wrapperClassName, ...rest },
  ref,
) {
  return (
    <div className={clsx('relative w-full min-w-0', wrapperClassName)}>
      <select
        ref={ref}
        className={clsx(
          'field-input appearance-none pr-9',
          error && 'field-input-error',
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { error, className, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={clsx('field-textarea', error && 'field-input-error', className)}
      {...rest}
    />
  );
});

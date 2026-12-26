import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'lime'
  | 'danger'
  | 'dangerOutline'
  | 'white';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white shadow-soft hover:bg-primary-700',
  secondary: 'border border-line bg-white text-ink shadow-sm hover:border-primary-200 hover:bg-primary-50/60',
  ghost: 'text-ink hover:bg-primary-50',
  lime: 'bg-accent text-primary-900 shadow-soft hover:bg-lime-400',
  danger: 'bg-red-600 text-white shadow-soft hover:bg-red-700',
  dangerOutline: 'border border-red-200 bg-white text-red-600 hover:bg-red-50',
  white: 'bg-white text-primary shadow-soft hover:bg-primary-50',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-xs leading-tight',
  md: 'px-4 py-2.5 text-sm leading-snug',
  lg: 'px-5 py-3 text-sm leading-snug sm:text-base',
};

export function buttonClasses(options?: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}): string {
  const { variant = 'primary', size = 'md', fullWidth = false, className } = options ?? {};
  return clsx(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  );
}

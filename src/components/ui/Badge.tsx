import type { ReactNode } from 'react';
import clsx from 'clsx';

export type BadgeTone = 'green' | 'lime' | 'amber' | 'red' | 'slate' | 'white';

const TONES: Record<BadgeTone, string> = {
  green: 'border-primary-200 bg-primary-50 text-primary-700',
  lime: 'border-lime-200 bg-accent-light text-accent-dark',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  red: 'border-red-200 bg-red-50 text-red-700',
  slate: 'border-line bg-slate-50 text-slate-600',
  white: 'border-white/30 bg-white/95 text-ink',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  icon?: ReactNode;
  dot?: boolean;
  className?: string;
}

export function Badge({ tone = 'green', children, icon, dot, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-tight',
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />}
      {icon}
      <span className="min-w-0">{children}</span>
    </span>
  );
}

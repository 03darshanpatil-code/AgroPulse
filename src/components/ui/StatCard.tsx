import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import clsx from 'clsx';

type Tone = 'green' | 'lime' | 'amber' | 'blue' | 'slate';

const TONES: Record<Tone, { tile: string; bar: string }> = {
  green: { tile: 'bg-primary-50 text-primary', bar: 'bg-primary' },
  lime: { tile: 'bg-accent-light text-accent-dark', bar: 'bg-accent' },
  amber: { tile: 'bg-amber-50 text-amber-700', bar: 'bg-amber-400' },
  blue: { tile: 'bg-sky-50 text-sky-700', bar: 'bg-sky-500' },
  slate: { tile: 'bg-slate-100 text-slate-600', bar: 'bg-slate-400' },
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  hint?: string;
  tone?: Tone;
  to?: string;
  linkLabel?: string;
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'green', to, linkLabel }: StatCardProps) {
  const content = (
    <>
      <span className={clsx('absolute inset-x-0 top-0 h-1', TONES[tone].bar)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium leading-snug text-muted">{label}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{value}</p>
        </div>
        <span className={clsx('icon-tile', TONES[tone].tile)}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      {hint && <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p>}
      {to && linkLabel && (
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary transition group-hover:gap-1.5">
          {linkLabel}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="card group relative block overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
      >
        {content}
      </Link>
    );
  }

  return <div className="card relative overflow-hidden p-5">{content}</div>;
}

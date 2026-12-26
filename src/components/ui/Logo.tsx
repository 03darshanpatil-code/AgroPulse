import clsx from 'clsx';

interface LogoProps {
  variant?: 'dark' | 'light';
  className?: string;
  compact?: boolean;
}

export function Logo({ variant = 'dark', className, compact = false }: LogoProps) {
  const light = variant === 'light';
  return (
    <span
      className={clsx('inline-flex items-center gap-2.5', className)}
      aria-label="AgroPulse"
    >
      <span
        className={clsx(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-soft',
          light ? 'bg-white' : 'bg-primary',
        )}
      >
        <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
          <path
            d="M32 53V29"
            stroke={light ? '#166534' : '#ECFCCB'}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M32 35c0-11 7.5-18.5 20-19.5 1 12-5.5 20.5-20 19.5Z"
            fill={light ? '#84CC16' : '#A3E635'}
          />
          <path
            d="M32 43c0-9-6.5-15.5-16.5-16.5C14.5 36.5 20 43.5 32 43Z"
            fill={light ? '#15803D' : '#D9F99D'}
          />
        </svg>
      </span>
      {!compact && (
        <span
          className={clsx(
            'text-[1.35rem] font-extrabold leading-none tracking-tight',
            light ? 'text-white' : 'text-ink',
          )}
        >
          Agro<span className={light ? 'text-lime-300' : 'text-primary'}>Pulse</span>
        </span>
      )}
    </span>
  );
}

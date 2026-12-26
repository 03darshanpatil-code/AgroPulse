import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { Logo } from '../ui/Logo';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  side?: 'farmer' | 'admin';
  wide?: boolean;
}

export function AuthLayout({ title, subtitle, children, side = 'farmer', wide = false }: AuthLayoutProps) {
  const { t } = useTranslation();
  const admin = side === 'admin';

  const points = admin
    ? [t('adminAuth.feature1'), t('adminAuth.feature2'), t('adminAuth.feature3')]
    : [t('landing.feature1Title'), t('landing.feature2Title'), t('landing.feature4Title')];

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside
        className={clsx(
          'relative hidden min-h-screen overflow-hidden lg:flex lg:flex-col lg:justify-between',
          admin ? 'bg-primary-900' : 'bg-primary',
        )}
      >
        {!admin && (
          <img
            src="/images/farmer-woman.jpg"
            alt={t('landing.aboutImageAlt')}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div
          className={clsx(
            'absolute inset-0',
            admin
              ? 'bg-primary-900'
              : 'bg-gradient-to-t from-primary-900 via-primary-900/70 to-primary-900/35',
          )}
          aria-hidden="true"
        />
        {admin && (
          <div
            className="absolute -right-24 -top-24 h-96 w-96 rounded-full border-[48px] border-white/5"
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 p-8 xl:p-10">
          <Link to="/" className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-300/40">
            <Logo variant="light" />
          </Link>
        </div>

        <div className="relative z-10 max-w-lg p-8 xl:p-10">
          {admin ? (
            <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-lime-300">
              <ShieldCheck className="h-7 w-7" aria-hidden="true" />
            </span>
          ) : null}
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-300">
            {admin ? t('adminAuth.restricted') : 'AgroPulse'}
          </p>
          <h2 className="mt-3 text-balance text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-[2.35rem]">
            {admin ? t('auth.adminSideTitle') : t('auth.farmerAuthSideTitle')}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/80">
            {admin ? t('auth.adminSideText') : t('auth.farmerAuthSideText')}
          </p>
          <ul className="mt-7 space-y-3">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm font-medium text-white/90">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 p-8 pt-0 xl:p-10 xl:pt-0">
          <p className="text-sm font-medium text-white/70">{t('common.tagline')}</p>
        </div>
      </aside>

      <main className="flex min-h-screen min-w-0 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link to="/" className="lg:hidden">
            <Logo />
          </Link>
          <Link
            to="/"
            className="hidden items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary lg:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('auth.backHome')}
          </Link>
          <LanguageSwitcher className="shrink-0" selectClassName="max-w-[9.5rem]" />
        </header>

        <div className="flex flex-1 justify-center px-4 pb-12 pt-2 sm:px-8 lg:items-center lg:pt-0">
          <div className={clsx('w-full', wide ? 'max-w-2xl' : 'max-w-md')}>
            <div className="mb-6">
              <h1 className="text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass, Home, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { buttonClasses } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';

export default function NotFound() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const dashboardPath = session?.role === 'admin' ? '/admin' : '/app';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12 text-center">
      <Link to="/" className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20">
        <Logo />
      </Link>

      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>
      <p className="mt-5 text-6xl font-extrabold tracking-tight text-primary sm:text-7xl">404</p>
      <h1 className="mt-3 text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        {t('admin.notFoundTitle')}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted sm:text-[15px]">
        {t('admin.notFoundDesc')}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className={buttonClasses({ variant: 'primary', size: 'md' })}>
          <Home className="h-4 w-4" aria-hidden="true" />
          {t('admin.backHome')}
        </Link>
        {session && (
          <Link
            to={dashboardPath}
            className={buttonClasses({ variant: 'secondary', size: 'md' })}
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            {t('admin.backDashboard')}
          </Link>
        )}
      </div>
    </div>
  );
}

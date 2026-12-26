import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ExternalLink,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  Sprout,
  Store,
  Tags,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { Logo } from '../ui/Logo';

interface AdminNavEntry {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
  badge?: number;
}

function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { session, logout } = useAuth();
  const { suggestions } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const pending = suggestions.filter((suggestion) => suggestion.status === 'pending').length;

  const entries: AdminNavEntry[] = [
    {
      to: '/admin',
      labelKey: 'nav.dashboard',
      icon: LayoutDashboard,
      isActive: (path) => path === '/admin' || path === '/admin/',
    },
    {
      to: '/admin/farmers',
      labelKey: 'nav.farmers',
      icon: Users,
      isActive: (path) => path.startsWith('/admin/farmers'),
    },
    {
      to: '/admin/buyers',
      labelKey: 'nav.buyers',
      icon: Store,
      isActive: (path) => path.startsWith('/admin/buyers'),
    },
    {
      to: '/admin/suggestions',
      labelKey: 'nav.suggestions',
      icon: Inbox,
      isActive: (path) => path.startsWith('/admin/suggestions'),
      badge: pending,
    },
    {
      to: '/admin/categories',
      labelKey: 'nav.categories',
      icon: Tags,
      isActive: (path) => path.startsWith('/admin/categories'),
    },
    {
      to: '/admin/listings',
      labelKey: 'nav.listings',
      icon: Sprout,
      isActive: (path) => path.startsWith('/admin/listings'),
    },
    {
      to: '/admin/settings',
      labelKey: 'nav.adminSettings',
      icon: KeyRound,
      isActive: (path) => path.startsWith('/admin/settings'),
    },
  ];

  const handleLogout = () => {
    onNavigate?.();
    logout();
    toast(t('layout.loggedOut'), 'info');
    navigate('/');
  };

  return (
    <>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label={t('layout.adminPanel')}>
        {entries.map((entry) => {
          const active = entry.isActive(pathname);
          const Icon = entry.icon;
          return (
            <Link
              key={entry.to}
              to={entry.to}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={clsx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                active
                  ? 'bg-white/95 text-primary-900 shadow-soft'
                  : 'text-white/75 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">{t(entry.labelKey)}</span>
              {entry.badge !== undefined && entry.badge > 0 && (
                <span
                  className={clsx(
                    'flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                    active ? 'bg-primary text-white' : 'bg-accent text-primary-900',
                  )}
                >
                  {entry.badge}
                </span>
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-200 transition hover:bg-red-500/15 hover:text-white"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          {t('nav.logout')}
        </button>
      </nav>
      <div className="space-y-2 border-t border-white/10 p-3">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          {t('common.viewSite')}
        </Link>
        <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-300 text-primary-900">
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{session?.name ?? 'Admin'}</p>
            <p className="truncate text-xs text-white/60">{session?.email}</p>
          </div>
        </div>
      </div>
    </>
  );
}

export function AdminLayout() {
  const { t } = useTranslation();
  const { ready } = useData();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface">
        <Logo />
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
        <p className="text-sm text-muted">{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-primary-900 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link
            to="/admin"
            className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-300/30"
          >
            <Logo variant="light" />
          </Link>
        </div>
        <div className="px-5 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-lime-300">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            {t('nav.adminPanel')}
          </span>
        </div>
        <AdminNav />
      </aside>

      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl p-2 text-ink transition hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 lg:hidden"
            aria-label={t('layout.openMenu')}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('layout.adminPanel')}
            </p>
            <p className="hidden truncate text-xs text-muted sm:block">{t('layout.adminSignedIn')}</p>
          </div>
          <LanguageSwitcher
            className="shrink-0"
            selectClassName="w-[5.75rem] sm:w-[7.25rem]"
          />
          <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-primary sm:flex">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-0 bg-ink/50"
              onClick={closeDrawer}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col bg-primary-900 shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
                <Logo variant="light" />
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-xl p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                  aria-label={t('layout.closeMenu')}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div className="px-5 pt-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-lime-300">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {t('nav.adminPanel')}
                </span>
              </div>
              <AdminNav onNavigate={closeDrawer} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

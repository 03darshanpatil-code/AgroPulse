import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  LineChart,
  Loader2,
  LogOut,
  MapPin,
  MapPinned,
  PlusCircle,
  Settings,
  Sprout,
  UserPlus,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { initials } from '../../utils/format';
import { Logo } from '../ui/Logo';
import { FarmerTopbar } from './FarmerTopbar';

interface NavEntry {
  to: string;
  labelKey: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

const SECTIONS: { titleKey: string; items: NavEntry[] }[] = [
  {
    titleKey: 'layout.farmerPortal',
    items: [
      {
        to: '/app',
        labelKey: 'nav.dashboard',
        icon: LayoutDashboard,
        isActive: (pathname) => pathname === '/app' || pathname === '/app/',
      },
      {
        to: '/app/crops',
        labelKey: 'nav.myCrops',
        icon: Sprout,
        isActive: (pathname) =>
          pathname.startsWith('/app/crops') && pathname !== '/app/crops/new',
      },
      {
        to: '/app/crops/new',
        labelKey: 'nav.addCrop',
        icon: PlusCircle,
        isActive: (pathname) => pathname === '/app/crops/new',
      },
    ],
  },
  {
    titleKey: 'nav.buyerDirectory',
    items: [
      {
        to: '/app/buyers',
        labelKey: 'nav.buyerDirectory',
        icon: Users,
        isActive: (pathname) => pathname.startsWith('/app/buyers'),
      },
      {
        to: '/app/market',
        labelKey: 'nav.marketPrices',
        icon: LineChart,
        isActive: (pathname) => pathname.startsWith('/app/market'),
      },
      {
        to: '/app/nearby',
        labelKey: 'nav.nearbyBuyers',
        icon: MapPinned,
        isActive: (pathname) => pathname.startsWith('/app/nearby'),
      },
      {
        to: '/app/suggest-buyer',
        labelKey: 'nav.suggestBuyer',
        icon: UserPlus,
        isActive: (pathname) => pathname.startsWith('/app/suggest-buyer'),
      },
    ],
  },
  {
    titleKey: 'nav.myProfile',
    items: [
      {
        to: '/app/profile',
        labelKey: 'nav.myProfile',
        icon: UserRound,
        isActive: (pathname) => pathname.startsWith('/app/profile'),
      },
      {
        to: '/app/settings',
        labelKey: 'nav.settings',
        icon: Settings,
        isActive: (pathname) => pathname.startsWith('/app/settings'),
      },
    ],
  },
];

const BOTTOM_NAV: { to: string; labelKey: string; icon: LucideIcon; isActive: (pathname: string) => boolean }[] = [
  {
    to: '/app',
    labelKey: 'nav.dashboard',
    icon: LayoutDashboard,
    isActive: (pathname) => pathname === '/app' || pathname === '/app/',
  },
  {
    to: '/app/crops',
    labelKey: 'nav.myCrops',
    icon: Sprout,
    isActive: (pathname) => pathname.startsWith('/app/crops') && pathname !== '/app/crops/new',
  },
  {
    to: '/app/buyers',
    labelKey: 'nav.buyerDirectory',
    icon: Users,
    isActive: (pathname) =>
      pathname.startsWith('/app/buyers') || pathname.startsWith('/app/nearby'),
  },
  {
    to: '/app/market',
    labelKey: 'nav.marketPrices',
    icon: LineChart,
    isActive: (pathname) => pathname.startsWith('/app/market'),
  },
  {
    to: '/app/profile',
    labelKey: 'nav.myProfile',
    icon: UserRound,
    isActive: (pathname) =>
      pathname.startsWith('/app/profile') || pathname.startsWith('/app/settings'),
  },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label={t('nav.farmerPortal')}>
      {SECTIONS.map((section, index) => (
        <div key={`${section.titleKey}-${index}`}>
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            {index === 0 ? t('layout.farmerPortal') : index === 1 ? t('nav.buyerDirectory') : t('nav.myProfile')}
          </p>
          <div className="space-y-1">
            {section.items.map((item) => {
              const active = item.isActive(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={clsx(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                    active
                      ? 'bg-primary text-white shadow-soft'
                      : 'text-slate-600 hover:bg-primary-50 hover:text-primary-700',
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { session, logout } = useAuth();
  const { farmers } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();
  const farmer = farmers.find((item) => item.id === session?.userId);
  const name = farmer?.fullName ?? session?.name ?? '';

  const handleLogout = () => {
    onNavigate?.();
    logout();
    toast(t('layout.loggedOut'), 'info');
    navigate('/');
  };

  return (
    <div className="space-y-3 border-t border-line p-3">
      <div className="rounded-2xl bg-primary-50/80 p-3">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {t('layout.pilot')}
        </p>
        <p className="mt-1 text-xs font-medium leading-relaxed text-primary-800">
          {t('layout.pilotValue')}
        </p>
      </div>
      <div className="flex items-center gap-3 px-1">
        {farmer?.photoUrl ? (
          <img src={farmer.photoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary">
            {initials(name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{name}</p>
          <p className="truncate text-xs text-muted">{t('common.farmer')}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100"
      >
        <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
        {t('nav.logout')}
      </button>
    </div>
  );
}

export function FarmerLayout() {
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
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-line bg-white lg:flex xl:w-[268px]">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Link
            to="/app"
            className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <Logo />
          </Link>
        </div>
        <NavList />
        <SidebarFooter />
      </aside>

      <div className="min-w-0 lg:pl-64 xl:pl-[268px]">
        <FarmerTopbar onOpenMenu={() => setDrawerOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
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
              className="absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col bg-white shadow-2xl"
              aria-label={t('layout.openMenu')}
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <Logo />
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-xl p-2 text-muted transition hover:bg-surface hover:text-ink"
                  aria-label={t('layout.closeMenu')}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <NavList onNavigate={closeDrawer} />
              <SidebarFooter onNavigate={closeDrawer} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur lg:hidden"
        aria-label={t('nav.menu')}
      >
        <div className="grid grid-cols-5 gap-0.5 px-1.5 pt-1.5">
          {BOTTOM_NAV.map((item) => {
            const active = item.isActive(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={clsx(
                  'flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center transition',
                  active ? 'bg-primary-50 text-primary' : 'text-muted hover:text-ink',
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="line-clamp-2 w-full text-center text-[11px] font-semibold leading-[1.15]">
                  {t(item.labelKey)}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

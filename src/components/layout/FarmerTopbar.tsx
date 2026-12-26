import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  Bell,
  ChevronDown,
  Clock3,
  FlaskConical,
  LogOut,
  Menu,
  Search,
  Settings,
  Sprout,
  Store,
  UserRound,
  XCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import type { Buyer, Crop } from '../../types';
import { initials } from '../../utils/format';
import { readValue, writeValue } from '../../services/storage';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';
import { Modal } from '../ui/Modal';
import { SampleBadge } from '../ui/StatusBadges';
import { FormField, Input } from '../ui/Field';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  to: string;
  kind: 'pending' | 'approved' | 'rejected' | 'buyer' | 'market';
}

const NOTIF_ICON = {
  pending: { Icon: Clock3, tone: 'bg-amber-50 text-amber-700' },
  approved: { Icon: BadgeCheck, tone: 'bg-primary-50 text-primary' },
  rejected: { Icon: XCircle, tone: 'bg-red-50 text-red-600' },
  buyer: { Icon: Store, tone: 'bg-primary-50 text-primary' },
  market: { Icon: FlaskConical, tone: 'bg-amber-50 text-amber-700' },
} as const;

interface SearchResultsProps {
  query: string;
  buyers: Buyer[];
  crops: Crop[];
  onNavigate: () => void;
}

function SearchResults({ query, buyers, crops, onNavigate }: SearchResultsProps) {
  const { t } = useTranslation();
  const hasResults = buyers.length > 0 || crops.length > 0;

  if (!query.trim()) {
    return <p className="px-4 py-5 text-sm text-muted">{t('layout.searchHint')}</p>;
  }
  if (!hasResults) {
    return (
      <div className="px-4 py-6 text-center">
        <p className="text-sm font-semibold text-ink">{t('layout.searchNoResults')}</p>
        <p className="mt-1 text-xs text-muted">{t('layout.searchHint')}</p>
      </div>
    );
  }

  return (
    <div className="max-h-[65vh] overflow-y-auto p-2">
      {buyers.length > 0 && (
        <div>
          <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            {t('layout.searchBuyers')}
          </p>
          {buyers.map((buyer) => (
            <Link
              key={buyer.id}
              to={`/app/buyers/${buyer.id}`}
              onClick={onNavigate}
              className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-surface"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                <Store className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
                  {buyer.businessName}
                  {buyer.isSample && <SampleBadge />}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {buyer.requiredCrops.join(', ')} · {buyer.village}, {buyer.district}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
      {crops.length > 0 && (
        <div>
          <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            {t('layout.searchCrops')}
          </p>
          {crops.map((crop) => (
            <Link
              key={crop.id}
              to={`/app/crops/${crop.id}/edit`}
              onClick={onNavigate}
              className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-surface"
            >
              {crop.image ? (
                <img src={crop.image} alt="" className="h-8 w-8 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{crop.cropName}</span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {crop.quantity} {t(`units.${crop.unit}`)} · {crop.village}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function FarmerTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const { session, logout } = useAuth();
  const { farmers, buyers, crops, suggestions } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const farmer = farmers.find((item) => item.id === session?.userId);
  const displayName = farmer?.fullName ?? session?.name ?? '';
  const ownCrops = useMemo(
    () => crops.filter((crop) => crop.farmerId === session?.userId),
    [crops, session?.userId],
  );

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const readKey = `notifications-read-${session?.userId ?? 'guest'}`;
  const [readIds, setReadIds] = useState<string[]>(() => readValue<string[]>(readKey, []));

  useEffect(() => {
    setReadIds(readValue<string[]>(readKey, []));
  }, [readKey]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const trimmed = query.trim().toLowerCase();
  const buyerMatches = useMemo(() => {
    if (!trimmed) return [];
    return buyers
      .filter((buyer) => {
        const haystack = [
          buyer.businessName,
          buyer.contactPerson,
          buyer.village,
          buyer.district,
          buyer.preferredLocation,
          ...buyer.requiredCrops,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(trimmed);
      })
      .sort((a, b) => Number(b.requirementStatus === 'active') - Number(a.requirementStatus === 'active'))
      .slice(0, 4);
  }, [buyers, trimmed]);

  const cropMatches = useMemo(() => {
    if (!trimmed) return [];
    return ownCrops
      .filter((crop) => `${crop.cropName} ${crop.village} ${crop.district}`.toLowerCase().includes(trimmed))
      .slice(0, 3);
  }, [ownCrops, trimmed]);

  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    const ownSuggestions = suggestions
      .filter((suggestion) => suggestion.farmerId === session?.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 4);
    ownSuggestions.forEach((suggestion) => {
      if (suggestion.status === 'pending') {
        items.push({
          id: `sug-${suggestion.id}-pending`,
          title: t('layout.notifSuggestionPending'),
          body: t('layout.notifSuggestionPendingBody', { business: suggestion.businessName }),
          to: '/app/suggest-buyer',
          kind: 'pending',
        });
      } else if (suggestion.status === 'approved') {
        items.push({
          id: `sug-${suggestion.id}-approved`,
          title: t('layout.notifSuggestionApproved'),
          body: t('layout.notifSuggestionApprovedBody', { business: suggestion.businessName }),
          to: suggestion.publishedBuyerId ? `/app/buyers/${suggestion.publishedBuyerId}` : '/app/suggest-buyer',
          kind: 'approved',
        });
      } else {
        items.push({
          id: `sug-${suggestion.id}-rejected`,
          title: t('layout.notifSuggestionRejected'),
          body: t('layout.notifSuggestionRejectedBody', { business: suggestion.businessName }),
          to: '/app/suggest-buyer',
          kind: 'rejected',
        });
      }
    });

    const activeBuyers = buyers
      .filter((buyer) => buyer.requirementStatus === 'active')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    activeBuyers.slice(0, 2).forEach((buyer) => {
      items.push({
        id: `buyer-${buyer.id}`,
        title: t('layout.notifRequirementTitle'),
        body: t('layout.notifRequirementBody', {
          buyer: buyer.businessName,
          crop: buyer.requiredCrops[0] ?? '',
        }),
        to: `/app/buyers/${buyer.id}`,
        kind: 'buyer',
      });
    });
    if (activeBuyers.length > 2) {
      items.push({
        id: 'buyer-more',
        title: t('layout.notifRequirementTitle'),
        body: t('layout.notifRequirementsMore', { count: activeBuyers.length }),
        to: '/app/buyers',
        kind: 'buyer',
      });
    }
    items.push({
      id: 'market-sample',
      title: t('layout.notifMarketTitle'),
      body: t('layout.notifMarketBody'),
      to: '/app/market',
      kind: 'market',
    });
    return items;
  }, [buyers, session?.userId, suggestions, t]);

  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length;

  const markAllRead = () => {
    const ids = Array.from(new Set([...readIds, ...notifications.map((item) => item.id)]));
    setReadIds(ids);
    writeValue(readKey, ids);
  };

  const markRead = (id: string) => {
    if (readIds.includes(id)) return;
    const ids = [...readIds, id];
    setReadIds(ids);
    writeValue(readKey, ids);
  };

  const closeSearch = () => {
    setQuery('');
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    toast(t('layout.loggedOut'), 'info');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-xl p-2 text-ink transition hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 lg:hidden"
          aria-label={t('layout.openMenu')}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Desktop search */}
        <div ref={searchRef} className="relative hidden min-w-0 flex-1 md:block md:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder={t('layout.searchPh')}
            aria-label={t('layout.searchPh')}
            className="field-input py-2 pl-10 pr-3"
          />
          {searchOpen && (
            <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
              <SearchResults
                query={query}
                buyers={buyerMatches}
                crops={cropMatches}
                onNavigate={closeSearch}
              />
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            className="rounded-xl p-2 text-ink transition hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 md:hidden"
            aria-label={t('common.search')}
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>

          <LanguageSwitcher
            className="shrink-0"
            selectClassName="w-[5.75rem] sm:w-[7.25rem]"
          />

          {/* Notifications */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((open) => !open);
                setProfileOpen(false);
              }}
              className="relative rounded-xl p-2 text-ink transition hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              aria-label={t('layout.notifications')}
              aria-expanded={notifOpen}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-[-3.4rem] top-12 z-50 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-line bg-white shadow-card sm:right-0 sm:w-96">
                <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <p className="text-sm font-bold text-ink">{t('layout.notifications')}</p>
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={unreadCount === 0}
                    className="text-xs font-semibold text-primary transition hover:text-primary-700 disabled:cursor-default disabled:text-slate-300"
                  >
                    {t('layout.markAllRead')}
                  </button>
                </div>
                <div className="max-h-[min(22rem,60vh)] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-muted">
                      {t('layout.noNotifications')}
                    </p>
                  ) : (
                    notifications.map((item) => {
                      const { Icon, tone } = NOTIF_ICON[item.kind];
                      const unread = !readIds.includes(item.id);
                      return (
                        <Link
                          key={item.id}
                          to={item.to}
                          onClick={() => {
                            markRead(item.id);
                            setNotifOpen(false);
                          }}
                          className={clsx(
                            'flex items-start gap-3 border-b border-line/70 px-4 py-3 transition last:border-b-0 hover:bg-surface',
                            unread && 'bg-primary-50/40',
                          )}
                        >
                          <span className={clsx('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', tone)}>
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start gap-2">
                              <span className="flex-1 text-sm font-semibold leading-snug text-ink">
                                {item.title}
                              </span>
                              {unread && (
                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                              )}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                              {item.body}
                            </span>
                          </span>
                        </Link>
                      );
                    })
                  )}
                </div>
                <div className="border-t border-line bg-surface/70 px-4 py-2.5">
                  <p className="text-[11px] font-medium text-muted">{t('layout.notifDemoNote')}</p>
                </div>
              </div>
            )}
          </div>

          {/* Profile menu */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((open) => !open);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl p-1 pr-1 transition hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 sm:pr-2"
              aria-label={t('layout.profile')}
              aria-expanded={profileOpen}
            >
              {farmer?.photoUrl ? (
                <img src={farmer.photoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary">
                  {initials(displayName)}
                </span>
              )}
              <span className="hidden min-w-0 text-left lg:block">
                <span className="block max-w-[9.5rem] truncate text-sm font-semibold leading-tight text-ink">
                  {displayName}
                </span>
                <span className="block text-[11px] leading-tight text-muted">
                  {t('common.farmer')}
                </span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-muted sm:block" aria-hidden="true" />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                <div className="border-b border-line px-4 py-3">
                  <p className="truncate text-sm font-bold text-ink">{displayName}</p>
                  <p className="truncate text-xs text-muted">
                    {farmer ? `${farmer.village}, ${farmer.district}` : session?.email}
                  </p>
                </div>
                <div className="p-1.5">
                  <Link
                    to="/app/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-surface"
                  >
                    <UserRound className="h-4 w-4 text-muted" aria-hidden="true" />
                    {t('layout.profile')}
                  </Link>
                  <Link
                    to="/app/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink transition hover:bg-surface"
                  >
                    <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
                    {t('layout.settings')}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {t('layout.logout')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
        title={t('layout.searchTitle')}
        size="md"
      >
        <FormField label={t('common.search')} htmlFor="mobile-global-search">
          <Input
            id="mobile-global-search"
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('layout.searchPh')}
          />
        </FormField>
        <div className="mt-3 -mx-2">
          <SearchResults
            query={query}
            buyers={buyerMatches}
            crops={cropMatches}
            onNavigate={closeSearch}
          />
        </div>
      </Modal>
    </header>
  );
}

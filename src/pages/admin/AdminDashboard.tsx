import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  FlaskConical,
  Inbox,
  PlusCircle,
  Sprout,
  Store,
  Tags,
  Users,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { buttonClasses } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import {
  CropStatusBadge,
  SuggestionStatusBadge,
} from '../../components/ui/StatusBadges';
import { BUYER_CATEGORY_KEYS } from '../../data/constants';
import type { Language } from '../../types';
import { formatDate, initials } from '../../utils/format';

export default function AdminDashboard() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { farmers, buyers, suggestions, crops } = useData();

  const activeFarmers = farmers.filter((farmer) => farmer.active).length;
  const verifiedBuyers = buyers.filter((buyer) => buyer.verificationStatus === 'verified').length;
  const pendingSuggestions = suggestions
    .filter((suggestion) => suggestion.status === 'pending')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const activeListings = crops.filter(
    (crop) => crop.moderationStatus !== 'removed' && crop.status === 'available',
  ).length;
  const recentListings = [...crops]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const farmerName = (id: string) =>
    farmers.find((farmer) => farmer.id === id)?.fullName ?? t('common.farmer');

  const quickActions = [
    {
      to: '/admin/buyers?add=1',
      label: t('admin.quickAddBuyer'),
      icon: PlusCircle,
      tile: 'bg-primary-50 text-primary',
    },
    {
      to: '/admin/suggestions',
      label: t('admin.quickReview'),
      icon: Inbox,
      tile: 'bg-amber-50 text-amber-700',
    },
    {
      to: '/admin/categories',
      label: t('admin.quickCategories'),
      icon: Tags,
      tile: 'bg-sky-50 text-sky-700',
    },
    {
      to: '/admin/farmers',
      label: t('admin.quickFarmers'),
      icon: Users,
      tile: 'bg-accent-light text-accent-dark',
    },
  ];

  return (
    <div>
      <PageHeader title={t('admin.dashboardTitle')} description={t('admin.dashboardSubtitle')} />

      <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50/80 px-4 py-4 sm:px-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700 shadow-sm">
          <FlaskConical className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="self-center text-sm leading-relaxed text-amber-900">{t('admin.demoBanner')}</p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Users}
          label={t('admin.statFarmers')}
          value={farmers.length}
          hint={t('admin.statFarmersHint', { count: activeFarmers })}
          tone="green"
          to="/admin/farmers"
          linkLabel={t('admin.quickFarmers')}
        />
        <StatCard
          icon={Store}
          label={t('admin.statBuyers')}
          value={buyers.length}
          hint={t('admin.statBuyersHint', { count: verifiedBuyers })}
          tone="blue"
          to="/admin/buyers"
          linkLabel={t('common.viewAll')}
        />
        <StatCard
          icon={Inbox}
          label={t('admin.statSuggestions')}
          value={pendingSuggestions.length}
          hint={t('admin.statSuggestionsHint')}
          tone="amber"
          to="/admin/suggestions"
          linkLabel={t('admin.quickReview')}
        />
        <StatCard
          icon={Sprout}
          label={t('admin.statListings')}
          value={activeListings}
          hint={t('admin.statListingsHint')}
          tone="lime"
          to="/admin/listings"
          linkLabel={t('common.viewAll')}
        />
      </div>

      <section className="mt-6" aria-label={t('admin.quickTitle')}>
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
          {t('admin.quickTitle')}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="card group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lift"
              >
                <span className={`icon-tile shrink-0 ${action.tile}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 text-sm font-bold leading-snug text-ink">
                  {action.label}
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                {t('admin.pendingTitle')}
              </h2>
              {pendingSuggestions.length > 0 && (
                <p className="mt-1 text-xs text-muted">
                  {t('adminSuggestions.pendingCount', { count: pendingSuggestions.length })}
                </p>
              )}
            </div>
            <Link
              to="/admin/suggestions"
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              {t('admin.quickReview')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {pendingSuggestions.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={t('admin.pendingEmpty')}
              className="mt-5 border-0 bg-surface/70 py-9"
            />
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {pendingSuggestions.slice(0, 5).map((suggestion) => (
                <li
                  key={suggestion.id}
                  className="flex flex-col gap-3 py-4 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xs font-extrabold text-amber-800">
                      {initials(suggestion.businessName)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-ink">{suggestion.businessName}</p>
                        <SuggestionStatusBadge status={suggestion.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {t(BUYER_CATEGORY_KEYS[suggestion.businessCategory])} ·{' '}
                        {suggestion.village}, {suggestion.district}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {t('adminSuggestions.submittedBy', { name: suggestion.farmerName })} ·{' '}
                        {formatDate(suggestion.createdAt, language)}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/admin/suggestions"
                    className={buttonClasses({ variant: 'primary', size: 'sm', className: 'shrink-0' })}
                  >
                    {t('admin.reviewBtn')}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
              {t('admin.recentListings')}
            </h2>
            <Link
              to="/admin/listings"
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              {t('common.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentListings.length === 0 ? (
            <EmptyState
              icon={Sprout}
              title={t('admin.noListings')}
              className="mt-5 border-0 bg-surface/70 py-9"
            />
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentListings.map((crop) => (
                <li key={crop.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                  {crop.image ? (
                    <img
                      src={crop.image}
                      alt={crop.cropName}
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                      <Sprout className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{crop.cropName}</p>
                    <p className="truncate text-xs text-muted">
                      {farmerName(crop.farmerId)} · {crop.village}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {crop.moderationStatus === 'removed' ? (
                      <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                        {t('adminListings.moderationRemoved')}
                      </span>
                    ) : (
                      <CropStatusBadge status={crop.status} />
                    )}
                    <span className="text-[10px] text-muted">
                      {formatDate(crop.createdAt, language)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

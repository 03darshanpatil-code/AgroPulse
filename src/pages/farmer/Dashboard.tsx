import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  ClipboardList,
  FlaskConical,
  IndianRupee,
  LayoutGrid,
  LineChart,
  MapPin,
  Package,
  Pencil,
  PlusCircle,
  Sprout,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { buttonClasses } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatCard } from '../../components/ui/StatCard';
import { CropStatusBadge, SampleBadge } from '../../components/ui/StatusBadges';
import { formatDate, formatINR, initials } from '../../utils/format';
import type { Language } from '../../types';

const QUICK_ACTIONS: { to: string; labelKey: string; descKey: string; Icon: LucideIcon; tone: string }[] = [
  { to: '/app/crops/new', labelKey: 'dashboard.qaAddCrop', descKey: 'dashboard.qaAddCropDesc', Icon: PlusCircle, tone: 'bg-primary-50 text-primary' },
  { to: '/app/buyers', labelKey: 'dashboard.qaFindBuyers', descKey: 'dashboard.qaFindBuyersDesc', Icon: Users, tone: 'bg-accent-light text-accent-dark' },
  { to: '/app/market', labelKey: 'dashboard.qaMarket', descKey: 'dashboard.qaMarketDesc', Icon: LineChart, tone: 'bg-amber-50 text-amber-700' },
  { to: '/app/suggest-buyer', labelKey: 'dashboard.qaSuggest', descKey: 'dashboard.qaSuggestDesc', Icon: UserPlus, tone: 'bg-sky-50 text-sky-700' },
];

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { session } = useAuth();
  const { farmers, crops, buyers, categories } = useData();

  const farmer = farmers.find((item) => item.id === session?.userId);
  const fullName = farmer?.fullName ?? session?.name ?? '';
  const firstName = fullName.split(/\s+/)[0] || fullName;

  const myCrops = crops.filter((crop) => crop.farmerId === session?.userId);
  const activeCropCount = myCrops.filter(
    (crop) => crop.status === 'available' && crop.moderationStatus !== 'removed',
  ).length;
  const activeBuyers = buyers.filter((buyer) => buyer.requirementStatus === 'active');
  const requirementCount = activeBuyers.reduce((total, buyer) => total + buyer.requiredCrops.length, 0);

  const recentBuyers = [...activeBuyers]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const recentCrops = [...myCrops]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);

  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? t('crops.categoryFallback');

  return (
    <div>
      <div className="flex flex-col gap-2">
        <h1 className="text-balance text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {t('dashboard.welcome')}
        </h1>
        <p className="text-sm leading-relaxed text-muted sm:text-[15px]">
          {t('dashboard.welcomeSub', { name: firstName })}
        </p>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-amber-900">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t('dashboard.demoBanner')}</p>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={t('nav.dashboard')}>
        <StatCard
          icon={Sprout}
          label={t('dashboard.stats.activeCrops')}
          value={activeCropCount}
          hint={t('dashboard.stats.activeCropsHint')}
          tone="green"
          to="/app/crops"
          linkLabel={t('dashboard.viewAllCrops')}
        />
        <StatCard
          icon={Users}
          label={t('dashboard.stats.buyers')}
          value={activeBuyers.length}
          hint={t('dashboard.stats.buyersHint')}
          tone="blue"
          to="/app/buyers"
          linkLabel={t('dashboard.viewAllBuyers')}
        />
        <StatCard
          icon={LayoutGrid}
          label={t('dashboard.stats.categories')}
          value={categories.length}
          hint={t('dashboard.stats.categoriesHint')}
          tone="amber"
          to="/app/crops/new"
          linkLabel={t('dashboard.qaAddCrop')}
        />
        <StatCard
          icon={ClipboardList}
          label={t('dashboard.stats.requirements')}
          value={requirementCount}
          hint={t('dashboard.stats.requirementsHint')}
          tone="lime"
          to="/app/buyers"
          linkLabel={t('dashboard.viewAllBuyers')}
        />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-ink">{t('dashboard.quickActions')}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map(({ to, labelKey, descKey, Icon, tone }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-3.5 rounded-2xl border border-line bg-white p-4 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-card"
            >
              <span className={`icon-tile ${tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold leading-snug text-ink">{t(labelKey)}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted">{t(descKey)}</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-primary"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        {/* Recent buyer requirements */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
            <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
              {t('dashboard.recentRequirements')}
            </h2>
            <Link
              to="/app/buyers"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary transition hover:gap-1.5 sm:text-sm"
            >
              {t('dashboard.viewAllBuyers')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentBuyers.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={Store}
                title={t('dashboard.noRequirements')}
                description={t('dashboard.noRequirementsDesc')}
                className="border-line py-8"
              />
            </div>
          ) : (
            <div className="divide-y divide-line border-t border-line">
              {recentBuyers.map((buyer) => (
                <div
                  key={buyer.id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-bold text-primary">
                    {initials(buyer.businessName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold leading-snug text-ink">{buyer.businessName}</p>
                      {buyer.isSample && <SampleBadge />}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-primary">
                      {buyer.requiredCrops.join(', ')}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Package className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        {buyer.quantityRequired} {t(`units.${buyer.quantityUnit}`)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        {buyer.village}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        {(buyer.expectedPrice ?? 0) > 0 ? (
                          <>
                            {formatINR(buyer.expectedPrice)}{' '}
                            {t(`units.per${buyer.priceUnit.charAt(0).toUpperCase()}${buyer.priceUnit.slice(1)}` as 'units.perQuintal')}
                          </>
                        ) : (
                          t('common.notProvided')
                        )}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/app/buyers/${buyer.id}`}
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'shrink-0 self-start sm:self-center',
                    })}
                  >
                    {t('common.viewDetails')}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent crops */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
            <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
              {t('dashboard.recentCrops')}
            </h2>
            <Link
              to="/app/crops"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary transition hover:gap-1.5 sm:text-sm"
            >
              {t('dashboard.viewAllCrops')}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentCrops.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={Sprout}
                title={t('dashboard.noCrops')}
                description={t('dashboard.noCropsDesc')}
                className="border-line py-8"
                action={
                  <Link
                    to="/app/crops/new"
                    className={buttonClasses({ variant: 'primary', size: 'sm' })}
                  >
                    {t('crops.addNew')}
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-line border-t border-line">
              {recentCrops.map((crop) => (
                <div key={crop.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
                  {crop.image ? (
                    <img
                      src={crop.image}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-xl border border-line object-cover"
                    />
                  ) : (
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                      <Sprout className="h-6 w-6" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-ink">{crop.cropName}</p>
                      <CropStatusBadge status={crop.status} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {categoryName(crop.categoryId)} · {formatDate(crop.harvestDate, language)}
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-ink">
                      {crop.quantity} {t(`units.${crop.unit}`)}
                      <span className="mx-1.5 font-normal text-slate-300">|</span>
                      <span className="text-primary">
                        {formatINR(crop.expectedPrice)}
                        <span className="text-xs font-medium text-muted">
                          {' '}
                          / {t(`units.${crop.priceUnit}`)}
                        </span>
                      </span>
                    </p>
                  </div>
                  {crop.moderationStatus !== 'removed' && (
                    <Link
                      to={`/app/crops/${crop.id}/edit`}
                      aria-label={`${t('common.edit')} ${crop.cropName}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-primary transition hover:bg-primary-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('common.edit')}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

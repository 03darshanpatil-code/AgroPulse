import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Search,
  SearchX,
  Sprout,
  Trash2,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Button, buttonClasses } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Field';
import { CropStatusBadge } from '../../components/ui/StatusBadges';
import { ServiceError } from '../../services/storage';
import { readValue, writeValue } from '../../services/storage';
import type { Crop, CropStatus, Language } from '../../types';
import { formatDate, formatINR } from '../../utils/format';

type SortKey = 'newest' | 'name' | 'priceHigh' | 'harvest';
type ViewMode = 'cards' | 'table';

export default function MyCrops() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { session } = useAuth();
  const { crops, categories, deleteCrop, setCropStatus } = useData();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CropStatus>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [view, setView] = useState<ViewMode>(() =>
    readValue<ViewMode>('crops-view', 'cards') === 'table' ? 'table' : 'cards',
  );
  const [deleteTarget, setDeleteTarget] = useState<Crop | null>(null);
  const [soldTarget, setSoldTarget] = useState<Crop | null>(null);
  const [busy, setBusy] = useState(false);

  const ownCrops = useMemo(
    () => crops.filter((crop) => crop.farmerId === session?.userId),
    [crops, session?.userId],
  );

  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? t('crops.categoryFallback');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = ownCrops.filter((crop) => {
      const matchesSearch =
        !term ||
        [crop.cropName, crop.village, crop.district, crop.description]
          .join(' ')
          .toLowerCase()
          .includes(term);
      const matchesCategory = categoryFilter === 'all' || crop.categoryId === categoryFilter;
      const matchesStatus = statusFilter === 'all' || crop.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sort === 'name') return a.cropName.localeCompare(b.cropName);
      if (sort === 'priceHigh') return b.expectedPrice - a.expectedPrice;
      if (sort === 'harvest') return a.harvestDate.localeCompare(b.harvestDate);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [ownCrops, search, categoryFilter, statusFilter, sort]);

  const hasFilters =
    search.trim() !== '' || categoryFilter !== 'all' || statusFilter !== 'all' || sort !== 'newest';

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setSort('newest');
  };

  const changeView = (next: ViewMode) => {
    setView(next);
    writeValue('crops-view', next);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteCrop(deleteTarget.id);
      toast(t('crops.deletedToast'));
      setDeleteTarget(null);
    } catch (caught) {
      toast(t(caught instanceof ServiceError ? `errors.${caught.code}` : 'errors.generic'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const confirmSold = async () => {
    if (!soldTarget) return;
    setBusy(true);
    try {
      await setCropStatus(soldTarget.id, 'sold');
      toast(t('crops.soldToast'));
      setSoldTarget(null);
    } catch (caught) {
      toast(t(caught instanceof ServiceError ? `errors.${caught.code}` : 'errors.generic'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const moderationBanner = (crop: Crop) => {
    if (crop.moderationStatus === 'flagged') {
      return (
        <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
          {t('crops.flaggedNote')}
          {crop.moderationNote ? ` ${crop.moderationNote}` : ''}
        </div>
      );
    }
    if (crop.moderationStatus === 'removed') {
      return (
        <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700">
          {t('crops.removedNote')}
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <PageHeader
        title={t('crops.title')}
        description={t('crops.subtitle')}
        actions={
          <Link to="/app/crops/new" className={buttonClasses({ variant: 'primary', size: 'md' })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('crops.addNew')}
          </Link>
        }
      />

      {ownCrops.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title={t('crops.emptyTitle')}
          description={t('crops.emptyDesc')}
          action={
            <Link to="/app/crops/new" className={buttonClasses({ variant: 'primary', size: 'md' })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('crops.addNew')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="card p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,0.85fr))_auto]">
              <div className="relative min-w-0 md:col-span-2 xl:col-span-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('crops.searchPh')}
                  aria-label={t('crops.searchPh')}
                  className="field-input pl-10"
                />
              </div>
              <Select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label={t('common.category')}
              >
                <option value="all">{t('crops.allCategories')}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as 'all' | CropStatus)}
                aria-label={t('common.status')}
              >
                <option value="all">{t('crops.allAvailability')}</option>
                <option value="available">{t('crops.statusAvailable')}</option>
                <option value="sold">{t('crops.statusSold')}</option>
                <option value="unavailable">{t('crops.statusUnavailable')}</option>
              </Select>
              <Select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                aria-label={t('crops.sortLabel')}
              >
                <option value="newest">{t('crops.sortNewest')}</option>
                <option value="name">{t('crops.sortName')}</option>
                <option value="priceHigh">{t('crops.sortPriceHigh')}</option>
                <option value="harvest">{t('crops.sortHarvest')}</option>
              </Select>
              <div
                className="inline-flex items-center justify-self-start rounded-xl border border-line bg-surface p-1 md:justify-self-end xl:self-center"
                role="group"
                aria-label={t('crops.viewAs')}
              >
                <button
                  type="button"
                  onClick={() => changeView('cards')}
                  aria-label={t('crops.viewCards')}
                  aria-pressed={view === 'cards'}
                  title={t('crops.viewCards')}
                  className={clsx(
                    'rounded-lg p-2 transition',
                    view === 'cards'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-muted hover:text-ink',
                  )}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => changeView('table')}
                  aria-label={t('crops.viewTable')}
                  aria-pressed={view === 'table'}
                  title={t('crops.viewTable')}
                  className={clsx(
                    'rounded-lg p-2 transition',
                    view === 'table'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-muted hover:text-ink',
                  )}
                >
                  <List className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>{t('crops.showing', { shown: filtered.length, total: ownCrops.length })}</span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="font-semibold text-primary transition hover:text-primary-700"
                >
                  {t('crops.clearFilters')}
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t('crops.noMatchTitle')}
              description={t('crops.noMatchDesc')}
              className="mt-5"
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  {t('crops.clearFilters')}
                </Button>
              }
            />
          ) : view === 'cards' ? (
            <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((crop) => {
                const removed = crop.moderationStatus === 'removed';
                return (
                  <article key={crop.id} className="card flex min-w-0 flex-col overflow-hidden">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-primary-50">
                      {crop.image ? (
                        <img
                          src={crop.image}
                          alt={crop.cropName}
                          loading="lazy"
                          className={clsx(
                            'h-full w-full object-cover transition duration-300 hover:scale-[1.02]',
                            removed && 'opacity-60 grayscale',
                          )}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-primary-300">
                          <Sprout className="h-12 w-12" aria-hidden="true" />
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <CropStatusBadge status={crop.status} />
                        {crop.moderationStatus === 'flagged' && (
                          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                            {t('crops.flaggedBadge')}
                          </span>
                        )}
                        {removed && (
                          <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                            {t('crops.removedBadge')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        {categoryName(crop.categoryId)}
                      </p>
                      <h3 className="mt-1.5 text-base font-bold leading-snug text-ink">{crop.cropName}</h3>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {crop.village}, {crop.district}
                      </p>
                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
                        {crop.description}
                      </p>

                      <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-surface p-3">
                        <div className="min-w-0">
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                            {t('crops.colQuantity')}
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold text-ink">
                            {crop.quantity} {t(`units.${crop.unit}`)}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                            {t('crops.colPrice')}
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold text-primary">
                            {formatINR(crop.expectedPrice)}
                            <span className="text-xs font-medium text-muted">
                              {' '}
                              / {t(`units.${crop.priceUnit}`)}
                            </span>
                          </dd>
                        </div>
                        <div className="col-span-2 flex items-center gap-1.5 border-t border-line pt-2 text-xs text-muted">
                          <span>{t('crops.colHarvest')}:</span>
                          <span className="font-semibold text-ink">
                            {formatDate(crop.harvestDate, language)}
                          </span>
                        </div>
                      </dl>

                      {moderationBanner(crop)}

                      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
                        {!removed && (
                          <Link
                            to={`/app/crops/${crop.id}/edit`}
                            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                            aria-label={`${t('common.edit')} ${crop.cropName}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            {t('common.edit')}
                          </Link>
                        )}
                        {crop.status === 'available' && !removed && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSoldTarget(crop)}
                            leftIcon={<BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            {t('crops.markSold')}
                          </Button>
                        )}
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          className="ml-auto"
                          onClick={() => setDeleteTarget(crop)}
                          aria-label={`${t('common.delete')} ${crop.cropName}`}
                          leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          {t('common.delete')}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card mt-5 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left">
                  <thead className="border-b border-line bg-surface/80">
                    <tr>
                      <th className="table-th">{t('crops.colCrop')}</th>
                      <th className="table-th">{t('crops.colQuantity')}</th>
                      <th className="table-th">{t('crops.colPrice')}</th>
                      <th className="table-th">{t('crops.colHarvest')}</th>
                      <th className="table-th">{t('crops.colLocation')}</th>
                      <th className="table-th">{t('common.status')}</th>
                      <th className="table-th text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filtered.map((crop) => {
                      const removed = crop.moderationStatus === 'removed';
                      return (
                        <tr key={crop.id} className="align-middle transition hover:bg-surface/50">
                          <td className="table-td">
                            <div className="flex items-center gap-3">
                              {crop.image ? (
                                <img
                                  src={crop.image}
                                  alt=""
                                  className="h-11 w-11 shrink-0 rounded-xl border border-line object-cover"
                                />
                              ) : (
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                                  <Sprout className="h-5 w-5" aria-hidden="true" />
                                </span>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-ink">{crop.cropName}</p>
                                <p className="truncate text-xs text-muted">
                                  {categoryName(crop.categoryId)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="table-td whitespace-nowrap font-medium">
                            {crop.quantity} {t(`units.${crop.unit}`)}
                          </td>
                          <td className="table-td whitespace-nowrap font-semibold text-primary">
                            {formatINR(crop.expectedPrice)}
                            <span className="text-xs font-medium text-muted">
                              {' '}
                              / {t(`units.${crop.priceUnit}`)}
                            </span>
                          </td>
                          <td className="table-td whitespace-nowrap">
                            {formatDate(crop.harvestDate, language)}
                          </td>
                          <td className="table-td whitespace-nowrap">{crop.village}</td>
                          <td className="table-td">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <CropStatusBadge status={crop.status} />
                              {crop.moderationStatus === 'flagged' && (
                                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  {t('crops.flaggedBadge')}
                                </span>
                              )}
                              {removed && (
                                <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                                  {t('crops.removedBadge')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="table-td">
                            <div className="flex items-center justify-end gap-1">
                              {!removed && (
                                <>
                                  <Link
                                    to={`/app/crops/${crop.id}/edit`}
                                    aria-label={`${t('common.edit')} ${crop.cropName}`}
                                    title={t('common.edit')}
                                    className="rounded-lg p-2 text-muted transition hover:bg-primary-50 hover:text-primary"
                                  >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                  </Link>
                                  {crop.status === 'available' && (
                                    <button
                                      type="button"
                                      onClick={() => setSoldTarget(crop)}
                                      aria-label={`${t('crops.markSold')} ${crop.cropName}`}
                                      title={t('crops.markSold')}
                                      className="rounded-lg p-2 text-muted transition hover:bg-primary-50 hover:text-primary"
                                    >
                                      <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                  )}
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(crop)}
                                aria-label={`${t('common.delete')} ${crop.cropName}`}
                                title={t('common.delete')}
                                className="rounded-lg p-2 text-muted transition hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('crops.deleteTitle')}
        description={t('crops.deleteDesc', { name: deleteTarget?.cropName ?? '' })}
        confirmLabel={t('crops.deleteConfirm')}
        onConfirm={() => void confirmDelete()}
        onClose={() => setDeleteTarget(null)}
        tone="danger"
        loading={busy}
      />

      <ConfirmDialog
        open={Boolean(soldTarget)}
        title={t('crops.soldTitle')}
        description={t('crops.soldDesc', { name: soldTarget?.cropName ?? '' })}
        confirmLabel={t('crops.soldConfirm')}
        onConfirm={() => void confirmSold()}
        onClose={() => setSoldTarget(null)}
        tone="primary"
        loading={busy}
      />
    </div>
  );
}

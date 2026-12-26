import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  Eye,
  Flag,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  Sprout,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Select } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { CropStatusBadge, ModerationBadge } from '../../components/ui/StatusBadges';
import { ServiceError } from '../../services/storage';
import type {
  Crop,
  CropStatus,
  Language,
  ModerationStatus,
} from '../../types';
import { formatDate, formatINR, perUnitKey } from '../../utils/format';

type ActionType = 'flag' | 'remove' | 'restore';

interface ActionState {
  crop: Crop;
  type: ActionType;
}

const ACTION_CONFIG: Record<
  ActionType,
  {
    status: ModerationStatus;
    titleKey: string;
    descKey: string;
    confirmKey: string;
    toastKey: string;
    noteKey?: string;
    danger: boolean;
  }
> = {
  flag: {
    status: 'flagged',
    titleKey: 'adminListings.flagTitle',
    descKey: 'adminListings.flagDesc',
    confirmKey: 'adminListings.flagConfirm',
    toastKey: 'adminListings.flaggedToast',
    noteKey: 'adminListings.defaultFlagNote',
    danger: false,
  },
  remove: {
    status: 'removed',
    titleKey: 'adminListings.removeTitle',
    descKey: 'adminListings.removeDesc',
    confirmKey: 'adminListings.removeConfirm',
    toastKey: 'adminListings.removedToast',
    noteKey: 'adminListings.defaultRemoveNote',
    danger: true,
  },
  restore: {
    status: 'active',
    titleKey: 'adminListings.restoreTitle',
    descKey: 'adminListings.restoreDesc',
    confirmKey: 'adminListings.restoreConfirm',
    toastKey: 'adminListings.restoredToast',
    danger: false,
  },
};

const MODERATION_OPTIONS: { value: ModerationStatus; labelKey: string }[] = [
  { value: 'active', labelKey: 'adminListings.moderationActive' },
  { value: 'flagged', labelKey: 'adminListings.moderationFlagged' },
  { value: 'removed', labelKey: 'adminListings.moderationRemoved' },
];

const AVAILABILITY_OPTIONS: { value: CropStatus; labelKey: string }[] = [
  { value: 'available', labelKey: 'crops.statusAvailable' },
  { value: 'sold', labelKey: 'crops.statusSold' },
  { value: 'unavailable', labelKey: 'crops.statusUnavailable' },
];

export default function AdminListings() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { crops, farmers, categories, moderateCrop } = useData();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [moderationFilter, setModerationFilter] = useState<'all' | ModerationStatus>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | CropStatus>('all');
  const [viewId, setViewId] = useState<string | null>(null);
  const [action, setAction] = useState<ActionState | null>(null);
  const [processing, setProcessing] = useState(false);

  const farmerName = (farmerId: string) =>
    farmers.find((farmer) => farmer.id === farmerId)?.fullName ?? t('common.farmer');
  const categoryName = (categoryId: string) =>
    categories.find((category) => category.id === categoryId)?.name ??
    t('crops.categoryFallback');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return crops
      .filter((crop) => {
        const haystack = [
          crop.cropName,
          farmerName(crop.farmerId),
          crop.village,
          crop.district,
          categoryName(crop.categoryId),
          crop.description,
        ]
          .join(' ')
          .toLowerCase();
        const matchesSearch = !term || haystack.includes(term);
        const matchesModeration =
          moderationFilter === 'all' || crop.moderationStatus === moderationFilter;
        const matchesAvailability =
          availabilityFilter === 'all' || crop.status === availabilityFilter;
        return matchesSearch && matchesModeration && matchesAvailability;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availabilityFilter, categories, crops, farmers, moderationFilter, search, t]);

  const viewCrop = crops.find((crop) => crop.id === viewId) ?? null;
  const hasFilters =
    search.trim() !== '' || moderationFilter !== 'all' || availabilityFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setModerationFilter('all');
    setAvailabilityFilter('all');
  };

  const handleConfirm = async () => {
    if (!action) return;
    const config = ACTION_CONFIG[action.type];
    setProcessing(true);
    try {
      await moderateCrop(action.crop.id, config.status, config.noteKey ? t(config.noteKey) : '');
      toast(t(config.toastKey));
      setAction(null);
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(code === 'notFound' ? 'errors.notFound' : 'errors.generic'), 'error');
    } finally {
      setProcessing(false);
    }
  };

  const actionButtons = (crop: Crop) => (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setViewId(crop.id)}
        leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('adminListings.view')}
      </Button>
      {crop.moderationStatus === 'active' && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setAction({ crop, type: 'flag' })}
          leftIcon={<Flag className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('adminListings.flag')}
        </Button>
      )}
      {crop.moderationStatus !== 'removed' && (
        <Button
          variant="dangerOutline"
          size="sm"
          onClick={() => setAction({ crop, type: 'remove' })}
          leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('adminListings.remove')}
        </Button>
      )}
      {crop.moderationStatus !== 'active' && (
        <Button
          variant="primary"
          size="sm"
          onClick={() => setAction({ crop, type: 'restore' })}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('adminListings.restore')}
        </Button>
      )}
    </>
  );

  const actionConfig = action ? ACTION_CONFIG[action.type] : null;

  return (
    <div>
      <PageHeader title={t('adminListings.title')} description={t('adminListings.subtitle')} />

      <section className="card p-4 sm:p-5" aria-label={t('adminListings.title')}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,0.85fr))_auto]">
          <div className="relative min-w-0 md:col-span-2 xl:col-span-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('adminListings.searchPh')}
              aria-label={t('adminListings.searchPh')}
              className="field-input pl-10"
            />
          </div>
          <Select
            value={moderationFilter}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'all' || value === 'active' || value === 'flagged' || value === 'removed') {
                setModerationFilter(value);
              }
            }}
            aria-label={t('adminListings.colModeration')}
          >
            <option value="all">{t('adminListings.allModeration')}</option>
            {MODERATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </Select>
          <Select
            value={availabilityFilter}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'all' || value === 'available' || value === 'sold' || value === 'unavailable') {
                setAvailabilityFilter(value);
              }
            }}
            aria-label={t('adminListings.colStatus')}
          >
            <option value="all">{t('adminListings.allAvailability')}</option>
            {AVAILABILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </Select>
          <Button
            variant="secondary"
            onClick={clearFilters}
            disabled={!hasFilters}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            className="w-full xl:w-auto"
          >
            {t('common.reset')}
          </Button>
        </div>
        <p className="mt-3 border-t border-line pt-3 text-xs font-semibold text-muted" aria-live="polite">
          {t('adminListings.results', { count: filtered.length })}
        </p>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title={t('adminListings.empty')}
          className="mt-5"
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                {t('adminListings.clearFilters')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <section className="card mt-5 hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] border-collapse text-left">
                <thead className="border-b border-line bg-surface/80">
                  <tr>
                    <th className="table-th">{t('adminListings.colCrop')}</th>
                    <th className="table-th">{t('adminListings.colFarmer')}</th>
                    <th className="table-th">{t('adminListings.colQuantity')}</th>
                    <th className="table-th">{t('adminListings.colPrice')}</th>
                    <th className="table-th">{t('adminListings.colLocation')}</th>
                    <th className="table-th">{t('adminListings.colStatus')}</th>
                    <th className="table-th">{t('adminListings.colModeration')}</th>
                    <th className="table-th text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((crop) => (
                    <tr key={crop.id} className="align-middle transition hover:bg-surface/50">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          {crop.image ? (
                            <img
                              src={crop.image}
                              alt=""
                              loading="lazy"
                              className="h-10 w-10 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                              <Sprout className="h-5 w-5" aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-ink">{crop.cropName}</p>
                            <p className="text-xs text-muted">{categoryName(crop.categoryId)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td whitespace-nowrap">{farmerName(crop.farmerId)}</td>
                      <td className="table-td whitespace-nowrap text-slate-600">
                        {crop.quantity} {t(`units.${crop.unit}`)}
                      </td>
                      <td className="table-td whitespace-nowrap text-slate-600">
                        {formatINR(crop.expectedPrice)}{' '}
                        <span className="text-xs text-muted">
                          {t(perUnitKey(crop.priceUnit))}
                        </span>
                      </td>
                      <td className="table-td whitespace-nowrap text-slate-600">
                        {crop.village}, {crop.district}
                      </td>
                      <td className="table-td">
                        <CropStatusBadge status={crop.status} />
                      </td>
                      <td className="table-td">
                        <ModerationBadge status={crop.moderationStatus} />
                      </td>
                      <td className="table-td">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {actionButtons(crop)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-5 space-y-4 lg:hidden">
            {filtered.map((crop) => (
              <article key={crop.id} className="card min-w-0 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  {crop.image ? (
                    <img
                      src={crop.image}
                      alt=""
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                      <Sprout className="h-6 w-6" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug text-ink">{crop.cropName}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {categoryName(crop.categoryId)} · {farmerName(crop.farmerId)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <CropStatusBadge status={crop.status} />
                      <ModerationBadge status={crop.moderationStatus} />
                    </div>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-xs">
                  <div className="rounded-xl bg-surface p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-muted">
                      {t('adminListings.colQuantity')}
                    </dt>
                    <dd className="mt-0.5 font-bold text-ink">
                      {crop.quantity} {t(`units.${crop.unit}`)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-surface p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-muted">
                      {t('adminListings.colPrice')}
                    </dt>
                    <dd className="mt-0.5 font-bold text-primary">
                      {formatINR(crop.expectedPrice)}{' '}
                      <span className="text-[11px] font-medium text-muted">
                        {t(perUnitKey(crop.priceUnit))}
                      </span>
                    </dd>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 text-slate-600">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    <dt className="sr-only">{t('adminListings.colLocation')}</dt>
                    <dd>
                      {crop.village}, {crop.district}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  {actionButtons(crop)}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Modal
        open={Boolean(viewCrop)}
        onClose={() => setViewId(null)}
        title={t('adminListings.detailsTitle')}
        size="lg"
        footer={
          <Button variant="secondary" onClick={() => setViewId(null)}>
            {t('common.close')}
          </Button>
        }
      >
        {viewCrop && (
          <div>
            {viewCrop.image ? (
              <img
                src={viewCrop.image}
                alt={viewCrop.cropName}
                className="aspect-[16/8] w-full rounded-2xl border border-line object-cover"
              />
            ) : (
              <div className="flex aspect-[16/8] w-full items-center justify-center rounded-2xl border border-line bg-surface text-primary">
                <Sprout className="h-10 w-10" aria-hidden="true" />
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-xl font-extrabold tracking-tight text-ink">
                  {viewCrop.cropName}
                </h3>
                <p className="mt-1 text-sm text-muted">{categoryName(viewCrop.categoryId)}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <CropStatusBadge status={viewCrop.status} />
                <ModerationBadge status={viewCrop.moderationStatus} />
              </div>
            </div>

            {viewCrop.description && (
              <p className="mt-4 text-sm leading-relaxed text-slate-600">{viewCrop.description}</p>
            )}

            <dl className="mt-5 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">{t('adminListings.farmer')}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {farmerName(viewCrop.farmerId)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">{t('adminListings.colLocation')}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {viewCrop.village}, {viewCrop.district}
                  </dd>
                </div>
              </div>
              <div className="rounded-xl bg-surface p-3.5">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {t('adminListings.colQuantity')}
                </dt>
                <dd className="mt-1 font-bold text-ink">
                  {viewCrop.quantity} {t(`units.${viewCrop.unit}`)}
                </dd>
              </div>
              <div className="rounded-xl bg-surface p-3.5">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {t('adminListings.colPrice')}
                </dt>
                <dd className="mt-1 font-bold text-primary">
                  {formatINR(viewCrop.expectedPrice)}{' '}
                  <span className="text-xs font-medium text-muted">
                    {t(perUnitKey(viewCrop.priceUnit))}
                  </span>
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">{t('cropForm.harvestDate')}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {formatDate(viewCrop.harvestDate, language)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted">{t('adminListings.created')}</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {formatDate(viewCrop.createdAt, language)}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 rounded-2xl border border-line bg-surface/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">
                {t('adminListings.moderationNote')}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {viewCrop.moderationStatus === 'active'
                  ? t('common.notAvailable')
                  : viewCrop.moderationNote || t('adminListings.noNote')}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(action)}
        onClose={() => {
          if (!processing) setAction(null);
        }}
        onConfirm={() => void handleConfirm()}
        title={action ? t(ACTION_CONFIG[action.type].titleKey) : ''}
        description={
          action
            ? t(ACTION_CONFIG[action.type].descKey, { name: action.crop.cropName })
            : ''
        }
        confirmLabel={action ? t(ACTION_CONFIG[action.type].confirmKey) : ''}
        tone={actionConfig?.danger ? 'danger' : 'primary'}
        loading={processing}
        note={action?.type === 'remove' ? t('adminListings.removeWarn') : undefined}
      />
    </div>
  );
}

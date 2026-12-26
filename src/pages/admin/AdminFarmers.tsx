import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  Copy,
  Eye,
  KeyRound,
  Languages,
  Mail,
  Phone,
  RotateCcw,
  Search,
  Sprout,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Field';
import { LANGUAGES } from '../../data/constants';
import { ServiceError } from '../../services/storage';
import type { Farmer, Language } from '../../types';
import {
  formatDate,
  formatPhoneDisplay,
  initials,
} from '../../utils/format';

type StatusFilter = 'all' | 'active' | 'inactive';

export default function AdminFarmers() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { farmers, crops, setFarmerActive, passwordRequests, resetFarmerPassword } = useData();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Farmer | null>(null);
  const [processing, setProcessing] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{
    temporaryPassword: string;
    farmerName: string;
    farmerMobile: string;
  } | null>(null);

  const pendingRequests = useMemo(
    () => passwordRequests.filter((request) => request.status === 'pending'),
    [passwordRequests],
  );

  const handleResetPassword = async (requestId: string) => {
    setResettingId(requestId);
    try {
      const result = await resetFarmerPassword(requestId);
      setResetResult(result);
      toast(t('adminFarmers.resetToast'));
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(`errors.${['notFound', 'invalidStatus'].includes(code) ? code : 'generic'}`), 'error');
    } finally {
      setResettingId(null);
    }
  };

  const copyTemporaryPassword = async () => {
    if (!resetResult) return;
    try {
      await navigator.clipboard.writeText(resetResult.temporaryPassword);
      toast(t('adminFarmers.resetCopied'));
    } catch {
      // Clipboard access may be blocked; the password stays visible on screen.
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return farmers
      .filter((farmer) => {
        const matchesSearch =
          !term ||
          [
            farmer.fullName,
            farmer.mobile,
            farmer.email,
            farmer.village,
            farmer.district,
            ...farmer.mainCrops,
          ]
            .join(' ')
            .toLowerCase()
            .includes(term);
        const matchesStatus =
          statusFilter === 'all' ||
          (statusFilter === 'active' ? farmer.active : !farmer.active);
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [farmers, search, statusFilter]);

  const selectedFarmer = farmers.find((farmer) => farmer.id === profileId) ?? null;
  const hasFilters = search.trim() !== '' || statusFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
  };

  const languageName = (code: Language) =>
    LANGUAGES.find((item) => item.code === code)?.native ?? code;

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    const target = confirmTarget;
    const nextActive = !target.active;
    setProcessing(true);
    try {
      await setFarmerActive(target.id, nextActive);
      toast(
        t(nextActive ? 'adminFarmers.activatedToast' : 'adminFarmers.deactivatedToast'),
      );
      setConfirmTarget(null);
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(`errors.${['notFound', 'notAllowed'].includes(code) ? code : 'generic'}`), 'error');
    } finally {
      setProcessing(false);
    }
  };

  const toggleButton = (farmer: Farmer, size: 'sm' | 'md' = 'sm') =>
    farmer.active ? (
      <Button
        variant="dangerOutline"
        size={size}
        onClick={() => setConfirmTarget(farmer)}
        leftIcon={<UserX className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('adminFarmers.deactivate')}
      </Button>
    ) : (
      <Button
        variant="primary"
        size={size}
        onClick={() => setConfirmTarget(farmer)}
        leftIcon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('adminFarmers.activate')}
      </Button>
    );

  const statusBadge = (farmer: Farmer) => (
    <Badge tone={farmer.active ? 'green' : 'red'} dot>
      {farmer.active ? t('adminFarmers.active') : t('adminFarmers.inactive')}
    </Badge>
  );

  return (
    <div>
      <PageHeader
        title={t('adminFarmers.title')}
        description={t('adminFarmers.subtitle')}
        actions={
          <Badge tone="slate" icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}>
            {t('admin.statFarmers')}: {farmers.length}
          </Badge>
        }
      />

      <section className="card mb-5 p-4 sm:p-5" aria-labelledby="password-requests-title">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="password-requests-title" className="text-base font-bold tracking-tight text-ink">
              {t('adminFarmers.resetTitle')}
              {pendingRequests.length > 0 && (
                <Badge tone="amber" className="ml-2 align-middle">
                  {pendingRequests.length}
                </Badge>
              )}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{t('adminFarmers.resetDesc')}</p>
          </div>
        </div>

        {pendingRequests.length === 0 ? (
          <p className="mt-4 rounded-xl bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted">
            {t('adminFarmers.resetEmpty')}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {pendingRequests.map((request) => (
              <li key={request.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{request.farmerName}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatPhoneDisplay(request.farmerMobile)}
                    {request.farmerEmail ? ` · ${request.farmerEmail}` : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {t('adminFarmers.resetRequestedOn', { date: formatDate(request.createdAt, language) })}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={resettingId === request.id}
                  disabled={resettingId !== null}
                  onClick={() => void handleResetPassword(request.id)}
                  leftIcon={resettingId !== request.id ? <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
                >
                  {resettingId === request.id ? t('adminFarmers.resetting') : t('adminFarmers.resetBtn')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-4 sm:p-5" aria-label={t('adminFarmers.title')}>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto]">
          <div className="relative min-w-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('adminFarmers.searchPh')}
              aria-label={t('adminFarmers.searchPh')}
              className="field-input pl-10"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'all' || value === 'active' || value === 'inactive') {
                setStatusFilter(value);
              }
            }}
            aria-label={t('adminFarmers.colStatus')}
          >
            <option value="all">{t('common.all')}</option>
            <option value="active">{t('adminFarmers.active')}</option>
            <option value="inactive">{t('adminFarmers.inactive')}</option>
          </Select>
          <Button
            variant="secondary"
            onClick={clearFilters}
            disabled={!hasFilters}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            className="w-full md:w-auto"
          >
            {t('common.reset')}
          </Button>
        </div>
        <p className="mt-3 border-t border-line pt-3 text-xs text-muted">
          {t('common.showing', { shown: filtered.length, total: farmers.length })}
        </p>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={farmers.length === 0 ? t('adminFarmers.empty') : t('adminFarmers.noResults')}
          className="mt-5"
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                {t('adminBuyers.clearFilters')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <section className="card mt-5 hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="border-b border-line bg-surface/80">
                  <tr>
                    <th className="table-th">{t('adminFarmers.colFarmer')}</th>
                    <th className="table-th">{t('adminFarmers.colMobile')}</th>
                    <th className="table-th">{t('adminFarmers.colLocation')}</th>
                    <th className="table-th">{t('adminFarmers.colCrops')}</th>
                    <th className="table-th">{t('adminFarmers.colJoined')}</th>
                    <th className="table-th">{t('adminFarmers.colStatus')}</th>
                    <th className="table-th text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((farmer) => (
                    <tr key={farmer.id} className="align-middle transition hover:bg-surface/50">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          {farmer.photoUrl ? (
                            <img
                              src={farmer.photoUrl}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-extrabold text-primary">
                              {initials(farmer.fullName)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-ink">{farmer.fullName}</p>
                            <p className="max-w-[200px] truncate text-xs text-muted">
                              {farmer.email || t('common.notProvided')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td whitespace-nowrap">{formatPhoneDisplay(farmer.mobile)}</td>
                      <td className="table-td whitespace-nowrap text-slate-600">
                        {farmer.village}, {farmer.district}
                      </td>
                      <td className="table-td">
                        {farmer.mainCrops.length > 0 ? (
                          <div className="flex max-w-[190px] flex-wrap gap-1">
                            {farmer.mainCrops.slice(0, 2).map((crop) => (
                              <span
                                key={crop}
                                className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-0.5 text-[11px] font-semibold text-primary-700"
                              >
                                {crop}
                              </span>
                            ))}
                            {farmer.mainCrops.length > 2 && (
                              <span className="px-1 text-[11px] font-semibold text-muted">
                                +{farmer.mainCrops.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted">{t('adminFarmers.cropsUnset')}</span>
                        )}
                      </td>
                      <td className="table-td whitespace-nowrap text-slate-600">
                        {formatDate(farmer.createdAt, language)}
                      </td>
                      <td className="table-td">{statusBadge(farmer)}</td>
                      <td className="table-td">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setProfileId(farmer.id)}
                            leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            {t('adminFarmers.view')}
                          </Button>
                          {toggleButton(farmer)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-5 space-y-4 lg:hidden">
            {filtered.map((farmer) => (
              <article key={farmer.id} className="card min-w-0 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  {farmer.photoUrl ? (
                    <img
                      src={farmer.photoUrl}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-extrabold text-primary">
                      {initials(farmer.fullName)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug text-ink">{farmer.fullName}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {farmer.village}, {farmer.district}
                    </p>
                  </div>
                  {statusBadge(farmer)}
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-2 border-t border-line pt-4 text-xs sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    <dt className="sr-only">{t('adminFarmers.colMobile')}</dt>
                    <dd className="font-semibold text-ink">
                      {formatPhoneDisplay(farmer.mobile)}
                    </dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    <dt className="sr-only">{t('adminFarmers.colJoined')}</dt>
                    <dd className="text-slate-600">{formatDate(farmer.createdAt, language)}</dd>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <Sprout className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    <dt className="sr-only">{t('adminFarmers.colCrops')}</dt>
                    <dd className="flex flex-wrap gap-1">
                      {farmer.mainCrops.length > 0 ? (
                        farmer.mainCrops.map((crop) => (
                          <span
                            key={crop}
                            className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-0.5 text-[11px] font-semibold text-primary-700"
                          >
                            {crop}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted">{t('adminFarmers.cropsUnset')}</span>
                      )}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setProfileId(farmer.id)}
                    leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {t('adminFarmers.view')}
                  </Button>
                  {toggleButton(farmer)}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <Modal
        open={Boolean(selectedFarmer)}
        onClose={() => setProfileId(null)}
        title={t('adminFarmers.profileTitle')}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setProfileId(null)}>
              {t('common.close')}
            </Button>
            {selectedFarmer && toggleButton(selectedFarmer, 'md')}
          </>
        }
      >
        {selectedFarmer && (
          <div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {selectedFarmer.photoUrl ? (
                <img
                  src={selectedFarmer.photoUrl}
                  alt={selectedFarmer.fullName}
                  className="h-20 w-20 shrink-0 rounded-full border border-line object-cover"
                />
              ) : (
                <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xl font-extrabold text-primary">
                  {initials(selectedFarmer.fullName)}
                </span>
              )}
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold tracking-tight text-ink">
                  {selectedFarmer.fullName}
                </h3>
                <p className="mt-0.5 text-sm text-muted">
                  {selectedFarmer.village}, {selectedFarmer.district}, {selectedFarmer.state}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {statusBadge(selectedFarmer)}
                  <span className="text-xs text-muted">
                    {t('adminFarmers.accountId')}: {selectedFarmer.id}
                  </span>
                </div>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">{t('common.mobile')}</dt>
                  <dd className="mt-0.5 break-words text-sm font-semibold text-ink">
                    {formatPhoneDisplay(selectedFarmer.mobile)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">{t('common.email')}</dt>
                  <dd className="mt-0.5 break-words text-sm font-semibold text-ink">
                    {selectedFarmer.email || t('common.notProvided')}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">{t('adminFarmers.experience')}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink">
                    {selectedFarmer.farmingExperience} {t('units.years')}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent-dark">
                  <Languages className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">
                    {t('adminFarmers.language')}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink">
                    {languageName(selectedFarmer.preferredLanguage)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">{t('adminFarmers.joined')}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink">
                    {formatDate(selectedFarmer.createdAt, language)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted">{t('adminFarmers.crops')}</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {selectedFarmer.mainCrops.length > 0 ? (
                      selectedFarmer.mainCrops.map((crop) => (
                        <span
                          key={crop}
                          className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-0.5 text-xs font-semibold text-primary-700"
                        >
                          {crop}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted">{t('adminFarmers.cropsUnset')}</span>
                    )}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
              <div className="rounded-xl bg-surface p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {t('adminFarmers.colCrops')} · {t('adminListings.colCrop')}
                </p>
                <p className="mt-1 text-sm font-bold text-ink">
                  {crops.filter((crop) => crop.farmerId === selectedFarmer.id).length}{' '}
                  {t('adminListings.title')}
                </p>
              </div>
              <div className="rounded-xl bg-surface p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {t('adminFarmers.colStatus')}
                </p>
                <p
                  className={clsx(
                    'mt-1 text-sm font-bold',
                    selectedFarmer.active ? 'text-primary' : 'text-red-600',
                  )}
                >
                  {selectedFarmer.active
                    ? t('adminFarmers.active')
                    : t('adminFarmers.inactive')}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => {
          if (!processing) setConfirmTarget(null);
        }}
        onConfirm={() => void handleToggleActive()}
        title={
          confirmTarget
            ? t(
                confirmTarget.active
                  ? 'adminFarmers.deactivateTitle'
                  : 'adminFarmers.activateTitle',
              )
            : ''
        }
        description={
          confirmTarget
            ? t(
                confirmTarget.active
                  ? 'adminFarmers.deactivateDesc'
                  : 'adminFarmers.activateDesc',
                { name: confirmTarget.fullName },
              )
            : ''
        }
        confirmLabel={
          confirmTarget
            ? t(confirmTarget.active ? 'adminFarmers.deactivate' : 'adminFarmers.activate')
            : ''
        }
        tone={confirmTarget?.active ? 'danger' : 'primary'}
        loading={processing}
      />

      <Modal
        open={Boolean(resetResult)}
        onClose={() => setResetResult(null)}
        title={t('adminFarmers.resetDoneTitle')}
        size="sm"
        footer={
          <Button onClick={() => setResetResult(null)}>{t('adminFarmers.resetDoneOk')}</Button>
        }
      >
        {resetResult && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600">
              {t('adminFarmers.resetDoneDesc', {
                name: resetResult.farmerName,
                mobile: formatPhoneDisplay(resetResult.farmerMobile),
              })}
            </p>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-3">
              <code className="break-all font-mono text-base font-bold text-ink" data-testid="temp-password">
                {resetResult.temporaryPassword}
              </code>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void copyTemporaryPassword()}
                leftIcon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('common.copy')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Clock3,
  Inbox,
  MapPin,
  Phone,
  ShieldCheck,
  Sprout,
  Store,
  UserRound,
  XCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField, Textarea } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { SuggestionStatusBadge } from '../../components/ui/StatusBadges';
import { BUYER_CATEGORY_KEYS } from '../../data/constants';
import { ServiceError } from '../../services/storage';
import type { BuyerSuggestion, Language, SuggestionStatus, Unit } from '../../types';
import {
  formatDate,
  formatINR,
  formatPhoneDisplay,
  initials,
  perUnitKey,
} from '../../utils/format';

type TabValue = 'all' | SuggestionStatus;

const TABS: { value: TabValue; labelKey: string }[] = [
  { value: 'pending', labelKey: 'adminSuggestions.tabPending' },
  { value: 'all', labelKey: 'adminSuggestions.tabAll' },
  { value: 'approved', labelKey: 'adminSuggestions.tabApproved' },
  { value: 'rejected', labelKey: 'adminSuggestions.tabRejected' },
];

export default function AdminSuggestions() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { suggestions, approveSuggestion, rejectSuggestion } = useData();
  const { toast } = useToast();

  const [tab, setTab] = useState<TabValue>('pending');
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const sorted = useMemo(
    () => [...suggestions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [suggestions],
  );
  const counts: Record<TabValue, number> = {
    all: sorted.length,
    pending: sorted.filter((item) => item.status === 'pending').length,
    approved: sorted.filter((item) => item.status === 'approved').length,
    rejected: sorted.filter((item) => item.status === 'rejected').length,
  };
  const visible = sorted.filter((item) => tab === 'all' || item.status === tab);
  const reviewTarget = suggestions.find((item) => item.id === reviewId) ?? null;
  const busy = approving || rejecting;

  const openReview = (suggestion: BuyerSuggestion) => {
    setReviewId(suggestion.id);
    setNote('');
    setNoteError('');
  };

  const closeReview = () => {
    if (busy) return;
    setReviewId(null);
    setNote('');
    setNoteError('');
  };

  const errorMessage = (caught: unknown): string => {
    if (caught instanceof ServiceError) {
      if (['invalidStatus', 'noteRequired', 'notFound', 'notAllowed'].includes(caught.code)) {
        return t(`errors.${caught.code}`);
      }
    }
    return t('errors.generic');
  };

  const handleApprove = async () => {
    if (!reviewTarget) return;
    setApproving(true);
    try {
      await approveSuggestion(reviewTarget.id, note);
      toast(t('adminSuggestions.approvedToast'));
      setReviewId(null);
      setNote('');
      setNoteError('');
    } catch (caught) {
      toast(errorMessage(caught), 'error');
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!reviewTarget) return;
    if (!note.trim()) {
      setNoteError(t('errors.noteRequired'));
      toast(t('errors.noteRequired'), 'error');
      return;
    }
    setRejecting(true);
    try {
      await rejectSuggestion(reviewTarget.id, note);
      toast(t('adminSuggestions.rejectedToast'));
      setReviewId(null);
      setNote('');
      setNoteError('');
    } catch (caught) {
      toast(errorMessage(caught), 'error');
    } finally {
      setRejecting(false);
    }
  };

  const detailRows = (suggestion: BuyerSuggestion) => (
    <dl className="grid gap-4 text-sm sm:grid-cols-2">
      <div className="flex items-start gap-3 sm:col-span-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
          <Store className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <dt className="text-xs text-muted">{t('common.businessName')}</dt>
          <dd className="mt-0.5 font-bold text-ink">{suggestion.businessName}</dd>
          <dd className="mt-0.5 text-xs text-muted">
            {t(BUYER_CATEGORY_KEYS[suggestion.businessCategory])}
          </dd>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
          <UserRound className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <dt className="text-xs text-muted">{t('common.contactPerson')}</dt>
          <dd className="mt-0.5 break-words font-semibold text-ink">
            {suggestion.contactPerson}
          </dd>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
          <Phone className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <dt className="text-xs text-muted">{t('common.phone')}</dt>
          <dd className="mt-0.5 break-words font-semibold text-ink">
            {formatPhoneDisplay(suggestion.phone)}
          </dd>
          <dd className="mt-0.5 text-xs text-muted">
            WhatsApp: {formatPhoneDisplay(suggestion.whatsapp)}
          </dd>
        </div>
      </div>
      <div className="flex items-start gap-3 sm:col-span-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
          <MapPin className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <dt className="text-xs text-muted">{t('common.address')}</dt>
          <dd className="mt-0.5 leading-relaxed text-ink">{suggestion.businessAddress}</dd>
          <dd className="mt-0.5 text-xs text-muted">
            {suggestion.village}, {suggestion.district}, {suggestion.state}
          </dd>
        </div>
      </div>
      <div className="flex items-start gap-3 sm:col-span-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent-dark">
          <Sprout className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <dt className="text-xs text-muted">{t('adminSuggestions.cropsLabel')}</dt>
          <dd className="mt-1.5 flex flex-wrap gap-1.5">
            {suggestion.requiredCrops.map((crop) => (
              <span
                key={crop}
                className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-1 text-xs font-semibold text-primary-700"
              >
                {crop}
              </span>
            ))}
          </dd>
          <dd className="mt-2 text-xs text-muted">
            {suggestion.quantityRequired} {t(`units.${suggestion.quantityUnit}`)} ·{' '}
            {t('adminSuggestions.expected')}:{' '}
            <span className="font-semibold text-ink">
              {suggestion.expectedPrice !== undefined
                ? `${formatINR(suggestion.expectedPrice)} ${t(perUnitKey('quintal' as Unit))}`
                : t('common.notProvided')}
            </span>
          </dd>
        </div>
      </div>
      {suggestion.additionalInfo && (
        <div className="rounded-xl bg-surface p-3.5 sm:col-span-2">
          <dt className="text-xs font-semibold text-muted">{t('suggest.additional')}</dt>
          <dd className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">
            {suggestion.additionalInfo}
          </dd>
        </div>
      )}
    </dl>
  );

  return (
    <div>
      <PageHeader
        title={t('adminSuggestions.title')}
        description={t('adminSuggestions.subtitle')}
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm leading-relaxed text-sky-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t('adminSuggestions.onlyAdmins')}</p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t('common.status')}>
        {TABS.map((item) => {
          const active = tab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setTab(item.value)}
              aria-pressed={active}
              className={clsx(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                active
                  ? 'border-primary bg-primary text-white shadow-soft'
                  : 'border-line bg-white text-slate-600 hover:border-primary-200 hover:text-primary',
              )}
            >
              {t(item.labelKey)}
              <span
                className={clsx(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  active ? 'bg-white/20 text-white' : 'bg-surface text-muted',
                )}
              >
                {counts[item.value]}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={Inbox} title={t('adminSuggestions.empty')} className="mt-5" />
      ) : (
        <div className="mt-5 space-y-4">
          {visible.map((suggestion) => (
            <article key={suggestion.id} className="card min-w-0 p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-extrabold text-primary">
                    {initials(suggestion.businessName)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold leading-snug text-ink sm:text-lg">
                      {suggestion.businessName}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {t(BUYER_CATEGORY_KEYS[suggestion.businessCategory])} · {suggestion.village},{' '}
                      {suggestion.district}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <span>{t('adminSuggestions.submittedBy', { name: suggestion.farmerName })}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t('adminSuggestions.submitted', {
                          date: formatDate(suggestion.createdAt, language),
                        })}
                      </span>
                    </p>
                  </div>
                </div>
                <SuggestionStatusBadge status={suggestion.status} />
              </div>

              <div className="mt-4 border-t border-line pt-4">{detailRows(suggestion)}</div>

              {suggestion.reviewerNote && (
                <div
                  className={clsx(
                    'mt-4 rounded-xl px-4 py-3 text-sm leading-relaxed',
                    suggestion.status === 'rejected'
                      ? 'bg-red-50 text-red-800'
                      : 'bg-primary-50/70 text-primary-800',
                  )}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wide opacity-75">
                    {t('adminSuggestions.reviewerNote')}
                  </p>
                  <p className="mt-1">{suggestion.reviewerNote}</p>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('adminSuggestions.consentYes')}
                  </span>
                  {suggestion.reviewedAt && (
                    <span>
                      {t('adminSuggestions.statusReviewed', {
                        date: formatDate(suggestion.reviewedAt, language),
                      })}
                    </span>
                  )}
                </div>
                {suggestion.status === 'pending' ? (
                  <Button
                    size="sm"
                    onClick={() => openReview(suggestion)}
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    className="shrink-0"
                  >
                    {t('adminSuggestions.review')}
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {suggestion.reviewedAt
                      ? formatDate(suggestion.reviewedAt, language)
                      : t('adminListings.noNote')}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(reviewTarget)}
        onClose={closeReview}
        title={t('adminSuggestions.review')}
        description={t('adminSuggestions.reviewSubtitle')}
        size="lg"
        closeOnOverlay={!busy}
        footer={
          <>
            <Button variant="secondary" onClick={closeReview} disabled={busy}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() => void handleReject()}
              loading={rejecting}
              disabled={busy && !rejecting}
              leftIcon={!rejecting ? <XCircle className="h-4 w-4" aria-hidden="true" /> : undefined}
            >
              {rejecting ? t('adminSuggestions.rejecting') : t('adminSuggestions.reject')}
            </Button>
            <Button
              onClick={() => void handleApprove()}
              loading={approving}
              disabled={busy && !approving}
              leftIcon={!approving ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : undefined}
            >
              {approving ? t('adminSuggestions.approving') : t('adminSuggestions.approve')}
            </Button>
          </>
        }
      >
        {reviewTarget && (
          <div>
            <div className="rounded-2xl border border-line bg-surface/60 p-4">
              {detailRows(reviewTarget)}
            </div>

            <div className="mt-5">
              <FormField
                label={t('adminSuggestions.reviewerNote')}
                htmlFor="suggestion-review-note"
                hint={t('adminSuggestions.optionalNote')}
                error={noteError || undefined}
              >
                <Textarea
                  id="suggestion-review-note"
                  rows={4}
                  value={note}
                  onChange={(event) => {
                    setNote(event.target.value);
                    if (noteError) setNoteError('');
                  }}
                  placeholder={t('adminSuggestions.reviewerNotePh')}
                  error={Boolean(noteError)}
                />
              </FormField>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50/80 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('adminSuggestions.onlyAdmins')}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

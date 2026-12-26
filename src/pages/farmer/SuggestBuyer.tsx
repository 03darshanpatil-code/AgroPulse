import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Info,
  ListChecks,
  MapPin,
  RotateCcw,
  Send,
  Store,
  UserPlus,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField, Input, Select, Textarea } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { SuggestionStatusBadge } from '../../components/ui/StatusBadges';
import { BUYER_CATEGORIES, BUYER_CATEGORY_KEYS, UNITS } from '../../data/constants';
import { ServiceError } from '../../services/storage';
import type { BuyerCategory, Language, SuggestionStatus, Unit } from '../../types';
import {
  formatDate,
  formatINR,
  isValidPhone,
  perUnitKey,
  telHref,
  waHref,
} from '../../utils/format';

interface SuggestionFormState {
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  businessCategory: BuyerCategory | '';
  businessAddress: string;
  village: string;
  district: string;
  crops: string;
  quantityRequired: string;
  quantityUnit: Unit;
  expectedPrice: string;
  additionalInfo: string;
  consent: boolean;
}

type SuggestionErrors = Partial<Record<keyof SuggestionFormState, string>>;

const EMPTY_FORM: SuggestionFormState = {
  businessName: '',
  contactPerson: '',
  phone: '',
  whatsapp: '',
  businessCategory: '',
  businessAddress: '',
  village: '',
  district: '',
  crops: '',
  quantityRequired: '',
  quantityUnit: 'quintal',
  expectedPrice: '',
  additionalInfo: '',
  consent: false,
};

const CROP_OPTIONS = [
  'Tomato', 'Onion', 'Potato', 'Greens', 'Ragi', 'Rice', 'Maize', 'Red Gram', 'Coconut', 'Sugarcane', 'Banana', 'Mango',
];

const STATUS_FILTERS: { value: 'all' | SuggestionStatus; labelKey: string }[] = [
  { value: 'all', labelKey: 'adminSuggestions.tabAll' },
  { value: 'pending', labelKey: 'suggest.statusPending' },
  { value: 'approved', labelKey: 'suggest.statusApproved' },
  { value: 'rejected', labelKey: 'suggest.statusRejected' },
];

export default function SuggestBuyer() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { session } = useAuth();
  const { suggestions, submitSuggestion } = useData();
  const { toast } = useToast();

  const [form, setForm] = useState<SuggestionFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<SuggestionErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedBusiness, setSubmittedBusiness] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SuggestionStatus>('all');

  const mySuggestions = useMemo(
    () =>
      suggestions
        .filter((suggestion) => suggestion.farmerId === session?.userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [session?.userId, suggestions],
  );

  const visibleSuggestions = mySuggestions.filter(
    (suggestion) => statusFilter === 'all' || suggestion.status === statusFilter,
  );

  const updateField = <K extends keyof SuggestionFormState>(
    field: K,
    value: SuggestionFormState[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmittedBusiness('');
  };

  const validate = (): SuggestionErrors => {
    const next: SuggestionErrors = {};
    if (form.businessName.trim().length < 2) next.businessName = t('validation.businessName');
    if (form.contactPerson.trim().length < 2) next.contactPerson = t('validation.contactPerson');
    if (!isValidPhone(form.phone)) next.phone = t('validation.phone');
    if (!isValidPhone(form.whatsapp)) next.whatsapp = t('validation.whatsapp');
    if (!form.businessCategory) next.businessCategory = t('validation.businessCategory');
    if (form.businessAddress.trim().length < 5) next.businessAddress = t('validation.address');
    if (!form.village.trim()) next.village = t('validation.villageRequired');
    if (!form.district.trim()) next.district = t('validation.districtRequired');
    if (form.crops.split(',').map((crop) => crop.trim()).filter(Boolean).length === 0) {
      next.crops = t('validation.crops');
    }
    const quantity = Number(form.quantityRequired);
    if (!form.quantityRequired.trim() || Number.isNaN(quantity) || quantity <= 0) {
      next.quantityRequired = t('validation.quantity');
    }
    if (form.expectedPrice.trim()) {
      const price = Number(form.expectedPrice);
      if (Number.isNaN(price) || price <= 0) next.expectedPrice = t('validation.expectedPrice');
    }
    if (!form.consent) next.consent = t('validation.consent');
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast(t('validation.fixErrors'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      const businessName = form.businessName.trim();
      await submitSuggestion({
        businessName,
        contactPerson: form.contactPerson,
        phone: form.phone,
        whatsapp: form.whatsapp,
        businessCategory: form.businessCategory as BuyerCategory,
        businessAddress: form.businessAddress,
        village: form.village,
        district: form.district,
        state: 'Karnataka',
        requiredCrops: form.crops.split(',').map((crop) => crop.trim()).filter(Boolean),
        quantityRequired: Number(form.quantityRequired),
        quantityUnit: form.quantityUnit,
        expectedPrice: form.expectedPrice.trim() ? Number(form.expectedPrice) : undefined,
        additionalInfo: form.additionalInfo,
        consent: true,
      });
      resetForm();
      setSubmittedBusiness(businessName);
      toast(t('suggest.successToast'));
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(`errors.${['notAllowed'].includes(code) ? code : 'generic'}`), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const sectionTitle = (title: string) => (
    <h2 className="text-sm font-bold uppercase tracking-wider text-primary">{title}</h2>
  );

  return (
    <div>
      <PageHeader title={t('suggest.title')} description={t('suggest.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {submittedBusiness && (
            <div className="flex flex-col gap-3 rounded-3xl border border-primary-200 bg-primary-50 p-5 sm:flex-row sm:items-start">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-ink">{t('suggest.successTitle')}</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  {t('suggest.successDesc', { business: submittedBusiness })}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setSubmittedBusiness('')}>
                {t('suggest.submitAnother')}
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="card p-5 sm:p-6">
            <div className="space-y-7">
              <section>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary">
                    <Store className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {sectionTitle(t('suggest.sectionBusiness'))}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={t('common.businessName')}
                    htmlFor="suggest-business"
                    required
                    error={errors.businessName}
                  >
                    <Input
                      id="suggest-business"
                      value={form.businessName}
                      onChange={(event) => updateField('businessName', event.target.value)}
                      placeholder={t('suggest.businessNamePh')}
                      error={Boolean(errors.businessName)}
                    />
                  </FormField>
                  <FormField
                    label={t('common.contactPerson')}
                    htmlFor="suggest-contact"
                    required
                    error={errors.contactPerson}
                  >
                    <Input
                      id="suggest-contact"
                      value={form.contactPerson}
                      onChange={(event) => updateField('contactPerson', event.target.value)}
                      placeholder={t('suggest.contactPersonPh')}
                      error={Boolean(errors.contactPerson)}
                    />
                  </FormField>
                  <FormField
                    label={t('common.phone')}
                    htmlFor="suggest-phone"
                    required
                    error={errors.phone}
                    hint={t('suggest.phoneHelp')}
                  >
                    <Input
                      id="suggest-phone"
                      type="tel"
                      inputMode="tel"
                      value={form.phone}
                      onChange={(event) => updateField('phone', event.target.value)}
                      placeholder={t('auth.mobilePh')}
                      error={Boolean(errors.phone)}
                    />
                  </FormField>
                  <FormField
                    label={t('common.whatsapp')}
                    htmlFor="suggest-whatsapp"
                    required
                    error={errors.whatsapp}
                  >
                    <Input
                      id="suggest-whatsapp"
                      type="tel"
                      inputMode="tel"
                      value={form.whatsapp}
                      onChange={(event) => updateField('whatsapp', event.target.value)}
                      placeholder={t('auth.mobilePh')}
                      error={Boolean(errors.whatsapp)}
                    />
                  </FormField>
                  <FormField
                    label={t('common.businessCategory')}
                    htmlFor="suggest-category"
                    required
                    error={errors.businessCategory}
                  >
                    <Select
                      id="suggest-category"
                      value={form.businessCategory}
                      onChange={(event) =>
                        updateField('businessCategory', event.target.value as BuyerCategory | '')
                      }
                      error={Boolean(errors.businessCategory)}
                    >
                      <option value="">{t('common.selectCategory')}</option>
                      {BUYER_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {t(BUYER_CATEGORY_KEYS[category])}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField
                    label={t('common.address')}
                    htmlFor="suggest-address"
                    required
                    error={errors.businessAddress}
                    className="sm:col-span-2"
                  >
                    <Input
                      id="suggest-address"
                      value={form.businessAddress}
                      onChange={(event) => updateField('businessAddress', event.target.value)}
                      placeholder={t('suggest.addressPh')}
                      error={Boolean(errors.businessAddress)}
                    />
                  </FormField>
                </div>
              </section>

              <section className="border-t border-line pt-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {sectionTitle(t('suggest.sectionLocation'))}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={t('common.village')}
                    htmlFor="suggest-village"
                    required
                    error={errors.village}
                  >
                    <Input
                      id="suggest-village"
                      value={form.village}
                      onChange={(event) => updateField('village', event.target.value)}
                      placeholder={t('suggest.sectionLocation')}
                      error={Boolean(errors.village)}
                    />
                  </FormField>
                  <FormField
                    label={t('common.district')}
                    htmlFor="suggest-district"
                    required
                    error={errors.district}
                  >
                    <Input
                      id="suggest-district"
                      value={form.district}
                      onChange={(event) => updateField('district', event.target.value)}
                      placeholder="Bengaluru Rural"
                      error={Boolean(errors.district)}
                    />
                  </FormField>
                </div>
              </section>

              <section className="border-t border-line pt-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {sectionTitle(t('suggest.sectionPurchase'))}
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={t('suggest.crops')}
                    htmlFor="suggest-crops"
                    required
                    error={errors.crops}
                    hint={t('suggest.cropsHelp')}
                    className="sm:col-span-2"
                  >
                    <Input
                      id="suggest-crops"
                      list="suggest-crop-options"
                      value={form.crops}
                      onChange={(event) => updateField('crops', event.target.value)}
                      placeholder={t('suggest.cropsPh')}
                      error={Boolean(errors.crops)}
                    />
                    <datalist id="suggest-crop-options">
                      {CROP_OPTIONS.map((crop) => (
                        <option key={crop} value={crop} />
                      ))}
                    </datalist>
                  </FormField>
                  <FormField
                    label={t('suggest.quantity')}
                    htmlFor="suggest-quantity"
                    required
                    error={errors.quantityRequired}
                  >
                    <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                      <Input
                        id="suggest-quantity"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={form.quantityRequired}
                        onChange={(event) => updateField('quantityRequired', event.target.value)}
                        placeholder="0"
                        error={Boolean(errors.quantityRequired)}
                      />
                      <Select
                        value={form.quantityUnit}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (value === 'kg' || value === 'quintal' || value === 'tonne') {
                            updateField('quantityUnit', value);
                          }
                        }}
                        aria-label={t('cropForm.quantityUnit')}
                      >
                        {UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {t(`units.${unit}`)}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </FormField>
                  <FormField
                    label={t('suggest.expectedPrice')}
                    htmlFor="suggest-price"
                    error={errors.expectedPrice}
                    hint={t('suggest.expectedPriceHelp')}
                  >
                    <Input
                      id="suggest-price"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={form.expectedPrice}
                      onChange={(event) => updateField('expectedPrice', event.target.value)}
                      placeholder="0"
                      error={Boolean(errors.expectedPrice)}
                    />
                  </FormField>
                  <FormField
                    label={t('suggest.additional')}
                    htmlFor="suggest-info"
                    optional
                    optionalLabel={t('common.optional')}
                    className="sm:col-span-2"
                  >
                    <Textarea
                      id="suggest-info"
                      rows={3}
                      value={form.additionalInfo}
                      onChange={(event) => updateField('additionalInfo', event.target.value)}
                      placeholder={t('suggest.additionalPh')}
                    />
                  </FormField>
                </div>
              </section>

              <section className="border-t border-line pt-6">
                <label htmlFor="suggest-consent" className="flex cursor-pointer items-start gap-3">
                  <input
                    id="suggest-consent"
                    type="checkbox"
                    checked={form.consent}
                    onChange={(event) => updateField('consent', event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-primary focus:ring-primary/20"
                    aria-invalid={Boolean(errors.consent)}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-relaxed text-ink">
                      {t('suggest.consentLabel')}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-slate-600">
                      {t('suggest.consent')}
                    </span>
                  </span>
                </label>
                {errors.consent && (
                  <p className="mt-2 text-xs font-medium text-red-600" role="alert">
                    {errors.consent}
                  </p>
                )}
              </section>

              <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  onClick={resetForm}
                  disabled={submitting}
                  leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                >
                  {t('suggest.reset')}
                </Button>
                <Button
                  type="submit"
                  loading={submitting}
                  leftIcon={!submitting ? <Send className="h-4 w-4" aria-hidden="true" /> : undefined}
                >
                  {submitting ? t('suggest.submitting') : t('suggest.submit')}
                </Button>
              </div>
            </div>
          </form>
        </div>

        <aside className="min-w-0 space-y-4">
          <section className="rounded-3xl bg-primary p-5 text-white shadow-lift sm:p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lime-300">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold leading-snug">{t('suggest.reviewTitle')}</h2>
            <ol className="mt-4 space-y-4">
              {[0, 1, 2].map((step) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-extrabold text-primary-900">
                    {step + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-primary-100/90">
                    {t(`suggest.reviewStep${step + 1}`)}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-900">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('suggest.pendingNote')}</span>
            </p>
          </section>

          <section className="card p-4">
            <p className="text-xs leading-relaxed text-muted">{t('suggest.demoNote')}</p>
          </section>
        </aside>
      </div>

      <section className="mt-10" id="my-suggestions">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {t('suggest.myTitle')}
            </h2>
            <p className="mt-1 text-sm text-muted">{t('suggest.pendingNote')}</p>
          </div>
        </div>

        {mySuggestions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t('common.status')}>
            {STATUS_FILTERS.map((filter) => {
              const count =
                filter.value === 'all'
                  ? mySuggestions.length
                  : mySuggestions.filter((item) => item.status === filter.value).length;
              const active = statusFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  aria-pressed={active}
                  className={clsx(
                    'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition',
                    active
                      ? 'border-primary bg-primary text-white shadow-soft'
                      : 'border-line bg-white text-slate-600 hover:border-primary-200 hover:text-primary',
                  )}
                >
                  {t(filter.labelKey)}
                  <span
                    className={clsx(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                      active ? 'bg-white/20 text-white' : 'bg-surface text-muted',
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {visibleSuggestions.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            title={t('suggest.emptyTitle')}
            description={t('suggest.emptyDesc')}
            className="mt-4"
          />
        ) : (
          <div className="mt-4 space-y-4">
            {visibleSuggestions.map((suggestion) => {
              const publishedBuyerExists =
                suggestion.publishedBuyerId &&
                suggestion.status === 'approved';
              return (
                <article key={suggestion.id} className="card p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-extrabold text-primary">
                        {suggestion.businessName.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold leading-snug text-ink">
                          {suggestion.businessName}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted">
                          {t(BUYER_CATEGORY_KEYS[suggestion.businessCategory])} · {suggestion.village},{' '}
                          {suggestion.district}
                        </p>
                      </div>
                    </div>
                    <SuggestionStatusBadge status={suggestion.status} />
                  </div>

                  <dl className="mt-4 grid gap-x-5 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div className="min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('common.contactPerson')}
                      </dt>
                      <dd className="mt-1 break-words font-semibold text-ink">
                        {suggestion.contactPerson}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('common.phone')}
                      </dt>
                      <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
                        <a href={telHref(suggestion.phone)} className="text-primary hover:underline">
                          {suggestion.phone}
                        </a>
                        <a
                          href={waHref(suggestion.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          WhatsApp
                        </a>
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('adminSuggestions.cropsLabel')}
                      </dt>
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
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('common.quantity')} · {t('adminSuggestions.expected')}
                      </dt>
                      <dd className="mt-1 font-semibold text-ink">
                        {suggestion.quantityRequired} {t(`units.${suggestion.quantityUnit}`)}
                        <span className="block text-xs font-medium text-muted">
                          {suggestion.expectedPrice !== undefined
                            ? `${formatINR(suggestion.expectedPrice)} ${t(perUnitKey('quintal' as Unit))}`
                            : t('common.notProvided')}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-xs text-muted sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <span>
                      {t('suggest.submittedOn', {
                        date: formatDate(suggestion.createdAt, language),
                      })}
                      {suggestion.reviewedAt
                        ? ` · ${t('suggest.reviewedOn', { date: formatDate(suggestion.reviewedAt, language) })}`
                        : ''}
                    </span>
                    {publishedBuyerExists && (
                      <Link
                        to={`/app/buyers/${suggestion.publishedBuyerId}`}
                        className="inline-flex items-center gap-1.5 font-bold text-primary transition hover:text-primary-700"
                      >
                        <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                        {t('suggest.publishedBuyer')}
                      </Link>
                    )}
                  </div>

                  {suggestion.reviewerNote && (
                    <div
                      className={clsx(
                        'mt-3 rounded-xl px-4 py-3 text-sm leading-relaxed',
                        suggestion.status === 'rejected'
                          ? 'bg-red-50 text-red-800'
                          : 'bg-primary-50/70 text-primary-800',
                      )}
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wide opacity-75">
                        {t('suggest.reviewerNote')}
                      </p>
                      <p className="mt-1">{suggestion.reviewerNote}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

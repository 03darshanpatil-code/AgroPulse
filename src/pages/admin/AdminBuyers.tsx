import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  FlaskConical,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { FormField, Input, Select, Textarea } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import {
  RequirementStatusBadge,
  SampleBadge,
  VerificationBadge,
} from '../../components/ui/StatusBadges';
import {
  BUYER_CATEGORIES,
  BUYER_CATEGORY_KEYS,
  DISTRICTS,
  LOCATIONS,
  UNITS,
} from '../../data/constants';
import { ServiceError } from '../../services/storage';
import type {
  Buyer,
  BuyerCategory,
  BuyerInput,
  Language,
  RequirementStatus,
  Unit,
  VerificationStatus,
} from '../../types';
import {
  daysFromNow,
  formatDate,
  formatINR,
  formatPhoneDisplay,
  getKnownLocation,
  initials,
  isValidPhone,
  perUnitKey,
} from '../../utils/format';

interface BuyerFormState {
  businessName: string;
  businessCategory: BuyerCategory | '';
  contactPerson: string;
  phone: string;
  whatsapp: string;
  address: string;
  village: string;
  district: string;
  state: string;
  requiredCrops: string;
  quantityRequired: string;
  quantityUnit: Unit;
  expectedPrice: string;
  priceUnit: Unit;
  preferredLocation: string;
  requirementDescription: string;
  description: string;
  verificationStatus: VerificationStatus;
  requirementStatus: RequirementStatus;
  expiryDate: string;
  isSample: boolean;
}

type BuyerErrors = Partial<Record<keyof BuyerFormState, string>>;

const CROP_DATALIST = [
  'Tomato', 'Onion', 'Potato', 'Greens', 'Ragi', 'Rice', 'Maize', 'Red Gram', 'Coconut', 'Sugarcane', 'Banana', 'Mango', 'Beans', 'Carrot', 'Cabbage', 'Chilli',
];

const VERIFICATION_OPTIONS: { value: VerificationStatus; labelKey: string }[] = [
  { value: 'verified', labelKey: 'buyers.verified' },
  { value: 'pending', labelKey: 'buyers.pending' },
  { value: 'unverified', labelKey: 'buyers.unverified' },
];

function emptyForm(): BuyerFormState {
  return {
    businessName: '',
    businessCategory: '',
    contactPerson: '',
    phone: '',
    whatsapp: '',
    address: '',
    village: '',
    district: '',
    state: 'Karnataka',
    requiredCrops: '',
    quantityRequired: '',
    quantityUnit: 'quintal',
    expectedPrice: '',
    priceUnit: 'quintal',
    preferredLocation: '',
    requirementDescription: '',
    description: '',
    verificationStatus: 'pending',
    requirementStatus: 'active',
    expiryDate: daysFromNow(60),
    isSample: false,
  };
}

function SectionHeading({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-primary">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-50">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      {children}
    </h3>
  );
}

export default function AdminBuyers() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { buyers, addBuyer, updateBuyer, deleteBuyer, verifyBuyer, setRequirementState } = useData();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState<'all' | VerificationStatus>('all');
  const [requirementFilter, setRequirementFilter] = useState<'all' | RequirementStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Buyer | null>(null);
  const [form, setForm] = useState<BuyerFormState>(emptyForm);
  const [errors, setErrors] = useState<BuyerErrors>({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Buyer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // The admin dashboard "Add buyer" shortcut opens this form directly.
  useEffect(() => {
    if (searchParams.get('add') !== '1') return;
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('add');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return buyers
      .filter((buyer) => {
        const haystack = [
          buyer.businessName,
          buyer.contactPerson,
          buyer.phone,
          buyer.whatsapp,
          buyer.address,
          buyer.village,
          buyer.district,
          buyer.preferredLocation,
          buyer.requiredCrops.join(' '),
          t(BUYER_CATEGORY_KEYS[buyer.businessCategory]),
        ]
          .join(' ')
          .toLowerCase();
        const matchesSearch = !term || haystack.includes(term);
        const matchesVerification =
          verificationFilter === 'all' || buyer.verificationStatus === verificationFilter;
        const matchesRequirement =
          requirementFilter === 'all' || buyer.requirementStatus === requirementFilter;
        return matchesSearch && matchesVerification && matchesRequirement;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [buyers, requirementFilter, search, t, verificationFilter]);

  const hasFilters =
    search.trim() !== '' || verificationFilter !== 'all' || requirementFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setVerificationFilter('all');
    setRequirementFilter('all');
  };

  const updateField = <K extends keyof BuyerFormState>(field: K, value: BuyerFormState[K]) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'village' && typeof value === 'string') {
        const known = getKnownLocation(value);
        if (known) next.district = known.district;
      }
      return next;
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (buyer: Buyer) => {
    setEditing(buyer);
    setForm({
      businessName: buyer.businessName,
      businessCategory: buyer.businessCategory,
      contactPerson: buyer.contactPerson,
      phone: buyer.phone,
      whatsapp: buyer.whatsapp,
      address: buyer.address,
      village: buyer.village,
      district: buyer.district,
      state: buyer.state || 'Karnataka',
      requiredCrops: buyer.requiredCrops.join(', '),
      quantityRequired: String(buyer.quantityRequired),
      quantityUnit: buyer.quantityUnit,
      expectedPrice: buyer.expectedPrice !== null ? String(buyer.expectedPrice) : '',
      priceUnit: buyer.priceUnit ?? 'quintal',
      preferredLocation: buyer.preferredLocation,
      requirementDescription: buyer.requirementDescription,
      description: buyer.description,
      verificationStatus: buyer.verificationStatus,
      requirementStatus: buyer.requirementStatus,
      expiryDate: buyer.expiryDate,
      isSample: buyer.isSample,
    });
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
  };

  const validate = (): BuyerErrors => {
    const next: BuyerErrors = {};
    if (form.businessName.trim().length < 2) next.businessName = t('validation.businessName');
    if (!form.businessCategory) next.businessCategory = t('validation.businessCategory');
    if (form.contactPerson.trim().length < 2) next.contactPerson = t('validation.contactPerson');
    if (!isValidPhone(form.phone)) next.phone = t('validation.phone');
    if (!isValidPhone(form.whatsapp)) next.whatsapp = t('validation.whatsapp');
    if (form.address.trim().length < 5) next.address = t('validation.address');
    if (form.village.trim().length < 2) next.village = t('validation.villageRequired');
    if (!form.district.trim()) next.district = t('validation.districtRequired');
    if (!form.state.trim()) next.state = t('validation.stateRequired');
    if (form.requiredCrops.split(',').map((crop) => crop.trim()).filter(Boolean).length === 0) {
      next.requiredCrops = t('validation.crops');
    }
    const quantity = Number(form.quantityRequired);
    if (!form.quantityRequired.trim() || Number.isNaN(quantity) || quantity <= 0) {
      next.quantityRequired = t('validation.quantity');
    }
    const price = Number(form.expectedPrice);
    if (!form.expectedPrice.trim() || Number.isNaN(price) || price <= 0) {
      next.expectedPrice = t('validation.expectedPrice');
    }
    if (form.preferredLocation.trim().length < 2) {
      next.preferredLocation = t('validation.preferredLocation');
    }
    if (form.requirementDescription.trim().length < 5) {
      next.requirementDescription = t('validation.requirementDesc');
    }
    if (!form.expiryDate) next.expiryDate = t('validation.expiry');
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

    const sameVillage =
      editing && editing.village.trim().toLowerCase() === form.village.trim().toLowerCase();

    const input: BuyerInput = {
      businessName: form.businessName,
      businessCategory: form.businessCategory as BuyerCategory,
      contactPerson: form.contactPerson,
      phone: form.phone,
      whatsapp: form.whatsapp,
      address: form.address,
      village: form.village,
      district: form.district,
      state: form.state,
      requiredCrops: form.requiredCrops.split(',').map((crop) => crop.trim()).filter(Boolean),
      quantityRequired: Number(form.quantityRequired),
      quantityUnit: form.quantityUnit,
      expectedPrice: Number(form.expectedPrice),
      priceUnit: form.priceUnit,
      preferredLocation: form.preferredLocation,
      requirementDescription: form.requirementDescription,
      description: form.description,
      verificationStatus: form.verificationStatus,
      requirementStatus: form.requirementStatus,
      expiryDate: form.expiryDate,
      latitude: sameVillage ? editing?.latitude : undefined,
      longitude: sameVillage ? editing?.longitude : undefined,
      isSample: form.isSample,
      source: editing ? undefined : form.isSample ? 'sample' : 'admin',
    };

    setSaving(true);
    try {
      if (editing) {
        await updateBuyer(editing.id, input);
        toast(t('adminBuyers.updatedToast'));
      } else {
        await addBuyer(input);
        toast(t('adminBuyers.addedToast'));
      }
      setModalOpen(false);
      setEditing(null);
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(`errors.${['notFound', 'notAllowed'].includes(code) ? code : 'generic'}`), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (buyer: Buyer) => {
    setBusyId(`verify-${buyer.id}`);
    try {
      await verifyBuyer(buyer.id, 'verified');
      toast(t('adminBuyers.verifiedToast'));
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(code === 'notFound' ? 'errors.notFound' : 'errors.generic'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRequirement = async (buyer: Buyer) => {
    const nextStatus: RequirementStatus =
      buyer.requirementStatus === 'active' ? 'expired' : 'active';
    setBusyId(`req-${buyer.id}`);
    try {
      await setRequirementState(buyer.id, nextStatus);
      toast(
        t(nextStatus === 'expired' ? 'adminBuyers.expiredToast' : 'adminBuyers.activatedToast'),
      );
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(code === 'notFound' ? 'errors.notFound' : 'errors.generic'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBuyer(deleteTarget.id);
      toast(t('adminBuyers.deletedToast'));
      setDeleteTarget(null);
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      toast(t(code === 'notFound' ? 'errors.notFound' : 'errors.generic'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const villageOptions = LOCATIONS.map((location) => location.name);
  if (form.village && !villageOptions.includes(form.village)) villageOptions.push(form.village);
  const districtOptions = [...DISTRICTS];
  if (form.district && !districtOptions.includes(form.district)) districtOptions.push(form.district);

  return (
    <div>
      <PageHeader
        title={t('adminBuyers.title')}
        description={t('adminBuyers.subtitle')}
        actions={
          <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            {t('adminBuyers.add')}
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-amber-900">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t('nearby.demoNote')}</p>
      </div>

      <section className="card mt-5 p-4 sm:p-5" aria-label={t('adminBuyers.title')}>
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
              placeholder={t('adminBuyers.searchPh')}
              aria-label={t('adminBuyers.searchPh')}
              className="field-input pl-10"
            />
          </div>
          <Select
            value={verificationFilter}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'all' || value === 'verified' || value === 'pending' || value === 'unverified') {
                setVerificationFilter(value);
              }
            }}
            aria-label={t('adminBuyers.verification')}
          >
            <option value="all">{t('adminBuyers.allVerification')}</option>
            {VERIFICATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </Select>
          <Select
            value={requirementFilter}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'all' || value === 'active' || value === 'expired') {
                setRequirementFilter(value);
              }
            }}
            aria-label={t('adminBuyers.requirementStatus')}
          >
            <option value="all">{t('adminBuyers.allRequirements')}</option>
            <option value="active">{t('buyers.active')}</option>
            <option value="expired">{t('buyers.expired')}</option>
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
          {t('adminBuyers.results', { count: filtered.length })}
        </p>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Store}
          title={t('adminBuyers.empty')}
          description={t('adminBuyers.emptyDesc')}
          className="mt-5"
          action={
            <>
              {hasFilters && (
                <Button variant="secondary" onClick={clearFilters}>
                  {t('adminBuyers.clearFilters')}
                </Button>
              )}
              <Button onClick={openAdd} leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
                {t('adminBuyers.add')}
              </Button>
            </>
          }
        />
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((buyer) => (
            <article key={buyer.id} className="card flex min-w-0 flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-extrabold text-primary">
                  {initials(buyer.businessName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-base font-bold leading-snug text-ink">
                      {buyer.businessName}
                    </h2>
                    {buyer.isSample && <SampleBadge />}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {t(BUYER_CATEGORY_KEYS[buyer.businessCategory])}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <VerificationBadge status={buyer.verificationStatus} />
                <RequirementStatusBadge status={buyer.requirementStatus} />
              </div>

              <dl className="mt-4 space-y-2 border-t border-line pt-4 text-xs">
                <div className="flex items-start gap-2">
                  <dt className="sr-only">{t('common.contactPerson')}</dt>
                  <dd className="min-w-0 text-sm font-semibold text-ink">
                    {buyer.contactPerson}
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  <dt className="sr-only">{t('common.phone')}</dt>
                  <dd className="text-slate-600">{formatPhoneDisplay(buyer.phone)}</dd>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  <dt className="sr-only">{t('adminBuyers.preferredLocation')}</dt>
                  <dd className="min-w-0 leading-relaxed text-slate-600">
                    {buyer.village}, {buyer.district}
                    <span className="block text-[11px] text-muted">
                      {buyer.preferredLocation}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {buyer.requiredCrops.map((crop) => (
                  <span
                    key={crop}
                    className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-1 text-xs font-semibold text-primary-700"
                  >
                    {crop}
                  </span>
                ))}
              </div>

              <div className="mt-4 grid flex-1 grid-cols-2 gap-2">
                <div className="rounded-xl bg-surface p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                    {t('adminBuyers.quantity')}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-ink">
                    {buyer.quantityRequired} {t(`units.${buyer.quantityUnit}`)}
                  </p>
                </div>
                <div className="rounded-xl bg-surface p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                    {t('common.expectedPrice')}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-primary">
                    {(buyer.expectedPrice ?? 0) > 0 ? (
                      <>
                        {formatINR(buyer.expectedPrice)}{' '}
                        <span className="text-[11px] font-medium text-muted">
                          {t(perUnitKey(buyer.priceUnit ?? 'quintal'))}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-muted">
                        {t('common.notProvided')}
                      </span>
                    )}
                  </p>
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('adminBuyers.expiryHelp')}
                  </span>
                  <span className="font-bold text-ink">
                    {formatDate(buyer.expiryDate, language)}
                  </span>
                </div>
              </div>

              {buyer.source === 'suggestion' && (
                <p className="mt-3 rounded-lg bg-primary-50/70 px-3 py-2 text-xs font-semibold text-primary-800">
                  {t('adminBuyers.addedBySuggestion')}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openEdit(buyer)}
                  leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t('common.edit')}
                </Button>
                {buyer.verificationStatus !== 'verified' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleVerify(buyer)}
                    loading={busyId === `verify-${buyer.id}`}
                    leftIcon={<BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {t('adminBuyers.verify')}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleRequirement(buyer)}
                  loading={busyId === `req-${buyer.id}`}
                  leftIcon={
                    buyer.requirementStatus === 'active' ? (
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )
                  }
                >
                  {t(
                    buyer.requirementStatus === 'active'
                      ? 'adminBuyers.expire'
                      : 'adminBuyers.activate',
                  )}
                </Button>
                <Button
                  variant="dangerOutline"
                  size="sm"
                  onClick={() => setDeleteTarget(buyer)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t('common.delete')}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? t('adminBuyers.formEditTitle') : t('adminBuyers.formAddTitle')}
        description={t('adminBuyers.formSubtitle')}
        size="xl"
        closeOnOverlay={!saving}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="buyer-form"
              loading={saving}
              leftIcon={!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : undefined}
            >
              {saving ? t('adminBuyers.saving') : t(editing ? 'adminBuyers.save' : 'adminBuyers.addSave')}
            </Button>
          </>
        }
      >
        <form id="buyer-form" onSubmit={handleSubmit} noValidate className="space-y-7">
          <section>
            <SectionHeading icon={Store}>{t('adminBuyers.sectionBusiness')}</SectionHeading>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('common.businessName')}
                htmlFor="buyer-business"
                required
                error={errors.businessName}
              >
                <Input
                  id="buyer-business"
                  value={form.businessName}
                  onChange={(event) => updateField('businessName', event.target.value)}
                  error={Boolean(errors.businessName)}
                />
              </FormField>
              <FormField
                label={t('common.businessCategory')}
                htmlFor="buyer-category"
                required
                error={errors.businessCategory}
              >
                <Select
                  id="buyer-category"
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
                label={t('adminBuyers.businessDescription')}
                htmlFor="buyer-description"
                optional
                optionalLabel={t('common.optional')}
                className="sm:col-span-2"
              >
                <Textarea
                  id="buyer-description"
                  rows={2}
                  value={form.description}
                  onChange={(event) => updateField('description', event.target.value)}
                  placeholder={t('adminBuyers.businessDescription')}
                />
              </FormField>
            </div>
          </section>

          <section className="border-t border-line pt-6">
            <SectionHeading icon={Phone}>{t('adminBuyers.sectionContact')}</SectionHeading>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('common.contactPerson')}
                htmlFor="buyer-contact"
                required
                error={errors.contactPerson}
              >
                <Input
                  id="buyer-contact"
                  value={form.contactPerson}
                  onChange={(event) => updateField('contactPerson', event.target.value)}
                  error={Boolean(errors.contactPerson)}
                />
              </FormField>
              <FormField
                label={t('common.phone')}
                htmlFor="buyer-phone"
                required
                error={errors.phone}
                hint={t('adminBuyers.phoneHelp')}
              >
                <Input
                  id="buyer-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(event) => updateField('phone', event.target.value)}
                  error={Boolean(errors.phone)}
                />
              </FormField>
              <FormField
                label={t('common.whatsapp')}
                htmlFor="buyer-whatsapp"
                required
                error={errors.whatsapp}
              >
                <Input
                  id="buyer-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={form.whatsapp}
                  onChange={(event) => updateField('whatsapp', event.target.value)}
                  error={Boolean(errors.whatsapp)}
                />
              </FormField>
              <FormField
                label={t('common.address')}
                htmlFor="buyer-address"
                required
                error={errors.address}
                className="sm:col-span-2"
              >
                <Input
                  id="buyer-address"
                  value={form.address}
                  onChange={(event) => updateField('address', event.target.value)}
                  error={Boolean(errors.address)}
                />
              </FormField>
              <FormField
                label={t('common.village')}
                htmlFor="buyer-village"
                required
                error={errors.village}
              >
                <Select
                  id="buyer-village"
                  value={form.village}
                  onChange={(event) => updateField('village', event.target.value)}
                  error={Boolean(errors.village)}
                >
                  <option value="">{t('common.selectVillage')}</option>
                  {villageOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label={t('common.district')}
                htmlFor="buyer-district"
                required
                error={errors.district}
              >
                <Select
                  id="buyer-district"
                  value={form.district}
                  onChange={(event) => updateField('district', event.target.value)}
                  error={Boolean(errors.district)}
                >
                  <option value="">{t('common.district')}</option>
                  {districtOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label={t('common.state')}
                htmlFor="buyer-state"
                required
                error={errors.state}
                className="sm:col-span-2"
              >
                <Input
                  id="buyer-state"
                  value={form.state}
                  onChange={(event) => updateField('state', event.target.value)}
                  error={Boolean(errors.state)}
                />
              </FormField>
            </div>
          </section>

          <section className="border-t border-line pt-6">
            <SectionHeading icon={Sprout}>{t('adminBuyers.sectionRequirement')}</SectionHeading>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('common.requiredCrops')}
                htmlFor="buyer-crops"
                required
                error={errors.requiredCrops}
                hint={t('adminBuyers.cropsHelp')}
                className="sm:col-span-2"
              >
                <Input
                  id="buyer-crops"
                  list="buyer-crop-options"
                  value={form.requiredCrops}
                  onChange={(event) => updateField('requiredCrops', event.target.value)}
                  placeholder="Tomato, Onion"
                  error={Boolean(errors.requiredCrops)}
                />
                <datalist id="buyer-crop-options">
                  {CROP_DATALIST.map((crop) => (
                    <option key={crop} value={crop} />
                  ))}
                </datalist>
              </FormField>
              <FormField
                label={t('adminBuyers.quantity')}
                htmlFor="buyer-quantity"
                required
                error={errors.quantityRequired}
              >
                <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                  <Input
                    id="buyer-quantity"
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
                    aria-label={t('adminBuyers.quantity')}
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
                label={t('common.expectedPrice')}
                htmlFor="buyer-price"
                required
                error={errors.expectedPrice}
              >
                <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                  <Input
                    id="buyer-price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={form.expectedPrice}
                    onChange={(event) => updateField('expectedPrice', event.target.value)}
                    placeholder="0"
                    error={Boolean(errors.expectedPrice)}
                  />
                  <Select
                    value={form.priceUnit}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === 'kg' || value === 'quintal' || value === 'tonne') {
                        updateField('priceUnit', value);
                      }
                    }}
                    aria-label={`${t('common.expectedPrice')} — ${t('common.quantity')}`}
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {t(perUnitKey(unit))}
                      </option>
                    ))}
                  </Select>
                </div>
              </FormField>
              <FormField
                label={t('adminBuyers.preferredLocation')}
                htmlFor="buyer-preferred"
                required
                error={errors.preferredLocation}
                className="sm:col-span-2"
              >
                <Input
                  id="buyer-preferred"
                  value={form.preferredLocation}
                  onChange={(event) => updateField('preferredLocation', event.target.value)}
                  error={Boolean(errors.preferredLocation)}
                />
              </FormField>
              <FormField
                label={t('adminBuyers.requirementDescription')}
                htmlFor="buyer-requirement"
                required
                error={errors.requirementDescription}
                className="sm:col-span-2"
              >
                <Textarea
                  id="buyer-requirement"
                  rows={3}
                  value={form.requirementDescription}
                  onChange={(event) => updateField('requirementDescription', event.target.value)}
                  error={Boolean(errors.requirementDescription)}
                />
              </FormField>
            </div>
          </section>

          <section className="border-t border-line pt-6">
            <SectionHeading icon={ShieldCheck}>{t('adminBuyers.sectionStatus')}</SectionHeading>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('adminBuyers.verification')}
                htmlFor="buyer-verification"
                required
              >
                <Select
                  id="buyer-verification"
                  value={form.verificationStatus}
                  onChange={(event) =>
                    updateField('verificationStatus', event.target.value as VerificationStatus)
                  }
                >
                  {VERIFICATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label={t('adminBuyers.requirementStatus')}
                htmlFor="buyer-req-status"
                required
              >
                <Select
                  id="buyer-req-status"
                  value={form.requirementStatus}
                  onChange={(event) =>
                    updateField('requirementStatus', event.target.value as RequirementStatus)
                  }
                >
                  <option value="active">{t('buyers.active')}</option>
                  <option value="expired">{t('buyers.expired')}</option>
                </Select>
              </FormField>
              <FormField
                label={t('common.expiryDate')}
                htmlFor="buyer-expiry"
                required
                error={errors.expiryDate}
                hint={t('adminBuyers.expiryHelp')}
                className="sm:col-span-2"
              >
                <Input
                  id="buyer-expiry"
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) => updateField('expiryDate', event.target.value)}
                  error={Boolean(errors.expiryDate)}
                  className="sm:max-w-xs"
                />
              </FormField>
              <div className="rounded-2xl border border-line bg-surface/70 p-4 sm:col-span-2">
                <label htmlFor="buyer-sample" className="flex cursor-pointer items-start gap-3">
                  <input
                    id="buyer-sample"
                    type="checkbox"
                    checked={form.isSample}
                    onChange={(event) => updateField('isSample', event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-line text-primary focus:ring-primary/20"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">
                      {t('adminBuyers.isSampleNote')}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      {t('nearby.demoNote')}
                    </span>
                  </span>
                </label>
                {editing?.source !== 'suggestion' && !editing && (
                  <p className="mt-2 text-xs text-muted">{t('adminBuyers.customBuyer')}</p>
                )}
                {editing?.source === 'suggestion' && (
                  <p className="mt-2 text-xs font-semibold text-primary">
                    {t('adminBuyers.addedBySuggestion')}
                  </p>
                )}
              </div>
            </div>
          </section>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
        title={t('adminBuyers.deleteTitle')}
        description={
          deleteTarget ? t('adminBuyers.deleteDesc', { name: deleteTarget.businessName }) : ''
        }
        confirmLabel={t('adminBuyers.deleteConfirm')}
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}

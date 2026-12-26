import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlignLeft,
  CheckCircle2,
  IndianRupee,
  Lightbulb,
  MapPin,
  Save,
  ShieldAlert,
  Sprout,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Button, buttonClasses } from '../../components/ui/Button';
import { FormField, Input, Select, Textarea } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { PhotoPicker } from '../../components/ui/PhotoPicker';
import { CropStatusBadge } from '../../components/ui/StatusBadges';
import { DISTRICTS, LOCATIONS, UNITS } from '../../data/constants';
import { ServiceError } from '../../services/storage';
import type { CropInput, CropStatus, Language, Unit } from '../../types';
import { formatDate, formatINR } from '../../utils/format';

type FormMode = 'add' | 'edit';

interface CropFormState {
  cropName: string;
  categoryId: string;
  image: string;
  quantity: string;
  unit: Unit;
  expectedPrice: string;
  priceUnit: Unit;
  harvestDate: string;
  village: string;
  district: string;
  description: string;
  status: CropStatus;
}

type CropFormErrors = Partial<Record<keyof CropFormState, string>>;

function FormSection({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <h2 className="text-base font-bold tracking-tight text-ink">{title}</h2>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function CropFormPage({ mode }: { mode: FormMode }) {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { crops, categories, farmers, addCrop, updateCrop } = useData();
  const { toast } = useToast();

  const crop = mode === 'edit' ? crops.find((item) => item.id === id) : undefined;
  const farmer = farmers.find((item) => item.id === session?.userId);
  const notFound = mode === 'edit' && (!crop || crop.farmerId !== session?.userId);
  const removed = crop?.moderationStatus === 'removed';

  const [form, setForm] = useState<CropFormState>(() =>
    crop
      ? {
          cropName: crop.cropName,
          categoryId: crop.categoryId,
          image: crop.image,
          quantity: String(crop.quantity),
          unit: crop.unit,
          expectedPrice: String(crop.expectedPrice),
          priceUnit: crop.priceUnit,
          harvestDate: crop.harvestDate,
          village: crop.village,
          district: crop.district,
          description: crop.description,
          status: crop.status,
        }
      : {
          cropName: '',
          categoryId: '',
          image: '',
          quantity: '',
          unit: 'quintal',
          expectedPrice: '',
          priceUnit: 'quintal',
          harvestDate: '',
          village: farmer?.village ?? '',
          district: farmer?.district ?? '',
          description: '',
          status: 'available',
        },
  );
  const [errors, setErrors] = useState<CropFormErrors>({});
  const [saving, setSaving] = useState(false);

  const updateField = <K extends keyof CropFormState>(field: K, value: CropFormState[K]) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'village') {
        const known = LOCATIONS.find((location) => location.name === value);
        if (known) next.district = known.district;
      }
      return next;
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const categoryName = categories.find((category) => category.id === form.categoryId)?.name ?? '—';

  const validate = (): CropFormErrors => {
    const next: CropFormErrors = {};
    const name = form.cropName.trim();
    if (name.length < 2 || name.length > 60) next.cropName = t('validation.cropName');
    if (!form.categoryId) next.categoryId = t('validation.category');
    const quantity = Number(form.quantity);
    if (!form.quantity.trim() || Number.isNaN(quantity) || quantity <= 0) {
      next.quantity = t('validation.quantity');
    }
    const price = Number(form.expectedPrice);
    if (!form.expectedPrice.trim() || Number.isNaN(price) || price <= 0) {
      next.expectedPrice = t('validation.price');
    }
    if (!form.harvestDate) next.harvestDate = t('validation.harvestDate');
    if (!form.village.trim()) next.village = t('validation.villageRequired');
    if (!form.district.trim()) next.district = t('validation.districtRequired');
    const description = form.description.trim();
    if (description.length < 10) next.description = t('validation.description');
    else if (description.length > 500) next.description = t('validation.maxDescription');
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
    const input: CropInput = {
      cropName: form.cropName,
      categoryId: form.categoryId,
      image: form.image,
      quantity: Number(form.quantity),
      unit: form.unit,
      expectedPrice: Number(form.expectedPrice),
      priceUnit: form.priceUnit,
      harvestDate: form.harvestDate,
      village: form.village,
      district: form.district,
      description: form.description,
      status: form.status,
    };
    setSaving(true);
    try {
      if (mode === 'edit' && crop) {
        await updateCrop(crop.id, input);
        toast(t('cropForm.updatedToast'));
      } else {
        await addCrop({ ...input, status: 'available' });
        toast(t('cropForm.createdToast'));
      }
      navigate('/app/crops');
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      const key = ['notFound', 'notAllowed'].includes(code) ? code : 'generic';
      toast(t(`errors.${key}`), 'error');
    } finally {
      setSaving(false);
    }
  };

  const headerTitle = mode === 'edit' ? t('cropForm.titleEdit') : t('cropForm.titleAdd');
  const headerDescription = mode === 'edit' ? t('cropForm.subtitleEdit') : t('cropForm.subtitleAdd');

  if (notFound) {
    return (
      <div>
        <PageHeader
          title={headerTitle}
          description={headerDescription}
          back={{ to: '/app/crops', label: t('cropForm.backToCrops') }}
        />
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary">
            <Sprout className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-ink">{t('cropForm.notFoundTitle')}</h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            {t('cropForm.notFoundDesc')}
          </p>
          <Link
            to="/app/crops"
            className={buttonClasses({ variant: 'primary', size: 'md', className: 'mt-5' })}
          >
            {t('cropForm.backToCrops')}
          </Link>
        </div>
      </div>
    );
  }

  if (removed) {
    return (
      <div>
        <PageHeader
          title={headerTitle}
          description={headerDescription}
          back={{ to: '/app/crops', label: t('cropForm.backToCrops') }}
        />
        <div className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-relaxed text-ink">{t('cropForm.removedBanner')}</p>
            {crop?.moderationNote && (
              <p className="mt-1 text-sm text-muted">{crop.moderationNote}</p>
            )}
          </div>
          <Link
            to="/app/crops"
            className={buttonClasses({ variant: 'secondary', size: 'md', className: 'shrink-0' })}
          >
            {t('cropForm.backToCrops')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={headerTitle}
        description={headerDescription}
        back={{ to: '/app/crops', label: t('cropForm.backToCrops') }}
      />

      {crop?.moderationStatus === 'flagged' && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-amber-900">
          {t('crops.flaggedNote')}
          {crop.moderationNote ? ` ${crop.moderationNote}` : ''}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <FormSection icon={Sprout} title={t('cropForm.sectionBasics')}>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              <FormField
                label={t('cropForm.name')}
                htmlFor="crop-name"
                required
                error={errors.cropName}
              >
                <Input
                  id="crop-name"
                  value={form.cropName}
                  onChange={(event) => updateField('cropName', event.target.value)}
                  placeholder={t('cropForm.namePh')}
                  maxLength={60}
                  error={Boolean(errors.cropName)}
                />
              </FormField>

              <FormField
                label={t('common.category')}
                htmlFor="crop-category"
                required
                error={errors.categoryId}
              >
                <Select
                  id="crop-category"
                  value={form.categoryId}
                  onChange={(event) => updateField('categoryId', event.target.value)}
                  error={Boolean(errors.categoryId)}
                >
                  <option value="">{t('common.selectCategory')}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t('cropForm.photo')}
                htmlFor="crop-photo"
                optional
                optionalLabel={t('common.optional')}
                hint={t('cropForm.photoHelp')}
                className="sm:col-span-2"
              >
                <PhotoPicker value={form.image} onChange={(value) => updateField('image', value)} />
              </FormField>
            </div>
          </FormSection>

          <FormSection icon={IndianRupee} title={t('cropForm.quantityUnit') + ' & ' + t('cropForm.priceUnit')}>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              <FormField
                label={t('cropForm.quantity')}
                htmlFor="crop-quantity"
                required
                error={errors.quantity}
              >
                <Input
                  id="crop-quantity"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.quantity}
                  onChange={(event) => updateField('quantity', event.target.value)}
                  placeholder="0"
                  error={Boolean(errors.quantity)}
                />
              </FormField>

              <FormField label={t('cropForm.quantityUnit')} htmlFor="crop-unit" required>
                <Select
                  id="crop-unit"
                  value={form.unit}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === 'kg' || value === 'quintal' || value === 'tonne') {
                      updateField('unit', value);
                    }
                  }}
                >
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {t(`units.${unit}`)}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t('cropForm.expectedPrice')}
                htmlFor="crop-price"
                required
                error={errors.expectedPrice}
                hint={t('cropForm.priceHelp', { unit: t(`units.${form.priceUnit}`) })}
              >
                <Input
                  id="crop-price"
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

              <FormField label={t('cropForm.priceUnit')} htmlFor="crop-price-unit" required>
                <Select
                  id="crop-price-unit"
                  value={form.priceUnit}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === 'kg' || value === 'quintal' || value === 'tonne') {
                      updateField('priceUnit', value);
                    }
                  }}
                >
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {t(`units.${unit}`)}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          </FormSection>

          <FormSection icon={MapPin} title={t('cropForm.harvestDate') + ' & ' + t('common.village')}>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              <FormField
                label={t('cropForm.harvestDate')}
                htmlFor="crop-harvest"
                required
                error={errors.harvestDate}
              >
                <Input
                  id="crop-harvest"
                  type="date"
                  value={form.harvestDate}
                  onChange={(event) => updateField('harvestDate', event.target.value)}
                  error={Boolean(errors.harvestDate)}
                />
              </FormField>

              <FormField
                label={t('common.village')}
                htmlFor="crop-village"
                required
                error={errors.village}
              >
                <Select
                  id="crop-village"
                  value={form.village}
                  onChange={(event) => updateField('village', event.target.value)}
                  error={Boolean(errors.village)}
                >
                  <option value="">{t('common.selectVillage')}</option>
                  {LOCATIONS.map((location) => (
                    <option key={location.name} value={location.name}>
                      {location.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t('common.district')}
                htmlFor="crop-district"
                required
                error={errors.district}
              >
                <Select
                  id="crop-district"
                  value={form.district}
                  onChange={(event) => updateField('district', event.target.value)}
                  error={Boolean(errors.district)}
                >
                  <option value="">{t('common.selectDistrict')}</option>
                  {DISTRICTS.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </Select>
              </FormField>

              {mode === 'edit' && (
                <FormField
                  label={t('cropForm.status')}
                  htmlFor="crop-status"
                  hint={t('cropForm.statusHelp')}
                >
                  <Select
                    id="crop-status"
                    value={form.status}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === 'available' || value === 'sold' || value === 'unavailable') {
                        updateField('status', value);
                      }
                    }}
                  >
                    <option value="available">{t('crops.statusAvailable')}</option>
                    <option value="sold">{t('crops.statusSold')}</option>
                    <option value="unavailable">{t('crops.statusUnavailable')}</option>
                  </Select>
                </FormField>
              )}
            </div>
          </FormSection>

          <FormSection icon={AlignLeft} title={t('common.description')}>
            <FormField
              label={t('common.description')}
              htmlFor="crop-description"
              required
              error={errors.description}
            >
              <Textarea
                id="crop-description"
                rows={5}
                maxLength={500}
                value={form.description}
                onChange={(event) => updateField('description', event.target.value)}
                placeholder={t('cropForm.descriptionPh')}
                error={Boolean(errors.description)}
              />
            </FormField>
            <p className="mt-1.5 text-right text-xs text-muted">
              {t('cropForm.descriptionCount', { count: form.description.length })}
            </p>
          </FormSection>
        </div>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-24 xl:self-start">
          <div className="card overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <p className="text-sm font-bold text-ink">{t('cropForm.previewTitle')}</p>
              <p className="mt-0.5 text-xs text-muted">{t('cropForm.previewNote')}</p>
            </div>
            <div className="p-4">
              <div className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="relative aspect-[16/10] overflow-hidden bg-primary-50">
                  {form.image ? (
                    <img src={form.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-primary-300">
                      <Sprout className="h-12 w-12" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <CropStatusBadge status={form.status} />
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    {categoryName}
                  </p>
                  <h3 className="mt-1 text-base font-bold leading-snug text-ink">
                    {form.cropName.trim() || t('common.preview')}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {form.description.trim() || t('cropForm.descriptionPh')}
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-surface p-3">
                    <div className="min-w-0">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {t('crops.colQuantity')}
                      </dt>
                      <dd className="mt-0.5 truncate text-sm font-bold text-ink">
                        {form.quantity ? `${form.quantity} ${t(`units.${form.unit}`)}` : '—'}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        {t('crops.colPrice')}
                      </dt>
                      <dd className="mt-0.5 truncate text-sm font-bold text-primary">
                        {form.expectedPrice
                          ? `${formatINR(Number(form.expectedPrice))} / ${t(`units.${form.priceUnit}`)}`
                          : '—'}
                      </dd>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-1 border-t border-line pt-2 text-xs">
                      <span className="text-muted">{t('cropForm.harvestDate')}</span>
                      <span className="font-semibold text-ink">
                        {form.harvestDate ? formatDate(form.harvestDate, language) : '—'}
                      </span>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-1 text-xs">
                      <span className="text-muted">{t('crops.colLocation')}</span>
                      <span className="font-semibold text-ink">{form.village || '—'}</span>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-primary-100 bg-primary-50/60 p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-ink">{t('cropForm.tipsTitle')}</h3>
            </div>
            <ul className="mt-3 space-y-2.5">
              {[t('cropForm.tip1'), t('cropForm.tip2'), t('cropForm.tip3')].map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end xl:col-span-2">
          <Link
            to="/app/crops"
            className={buttonClasses({ variant: 'secondary', size: 'md', className: 'w-full sm:w-auto' })}
          >
            {t('common.cancel')}
          </Link>
          <Button
            type="submit"
            size="md"
            loading={saving}
            className="w-full sm:w-auto"
            leftIcon={!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : undefined}
          >
            {saving ? t('cropForm.saving') : mode === 'edit' ? t('cropForm.saveEdit') : t('cropForm.saveAdd')}
          </Button>
        </div>
      </form>
    </div>
  );
}

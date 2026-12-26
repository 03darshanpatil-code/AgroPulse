import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BadgeCheck,
  CalendarDays,
  Languages,
  MapPin,
  RotateCcw,
  Save,
  Sprout,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { PhotoPicker } from '../../components/ui/PhotoPicker';
import {
  DISTRICTS,
  LANGUAGES,
  LOCATIONS,
  MAIN_CROP_OPTIONS,
} from '../../data/constants';
import { changeLanguage, isLanguage } from '../../i18n';
import { ServiceError } from '../../services/storage';
import type { FarmerProfileInput, Language } from '../../types';
import {
  formatDate,
  initials,
  isValidEmail,
  isValidPhone,
} from '../../utils/format';

interface ProfileFormState {
  fullName: string;
  mobile: string;
  email: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: Language;
  farmingExperience: string;
  mainCrops: string[];
  photoUrl: string;
}

type ProfileErrors = Partial<Record<keyof ProfileFormState, string>>;

export default function Profile() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { session, syncSession } = useAuth();
  const { farmers, updateFarmerProfile } = useData();
  const { toast } = useToast();

  const farmer = farmers.find((item) => item.id === session?.userId);

  const buildForm = (): ProfileFormState => ({
    fullName: farmer?.fullName ?? '',
    mobile: farmer?.mobile ?? '',
    email: farmer?.email ?? '',
    village: farmer?.village ?? '',
    district: farmer?.district ?? '',
    state: farmer?.state ?? 'Karnataka',
    preferredLanguage: farmer?.preferredLanguage ?? 'en',
    farmingExperience: String(farmer?.farmingExperience ?? 0),
    mainCrops: farmer?.mainCrops ?? [],
    photoUrl: farmer?.photoUrl ?? '',
  });

  const [form, setForm] = useState<ProfileFormState>(buildForm);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);

  if (!farmer) {
    return (
      <div>
        <PageHeader title={t('profile.title')} description={t('profile.subtitle')} />
        <div className="card p-6 text-sm text-muted">{t('errors.notFound')}</div>
      </div>
    );
  }

  const cropOptions = Array.from(new Set([...MAIN_CROP_OPTIONS, ...farmer.mainCrops]));

  const updateField = <K extends keyof ProfileFormState>(field: K, value: ProfileFormState[K]) => {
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

  const toggleCrop = (crop: string) => {
    setForm((current) => ({
      ...current,
      mainCrops: current.mainCrops.includes(crop)
        ? current.mainCrops.filter((item) => item !== crop)
        : [...current.mainCrops, crop],
    }));
  };

  const validate = (): ProfileErrors => {
    const next: ProfileErrors = {};
    if (form.fullName.trim().length < 3) next.fullName = t('validation.nameRequired');
    if (!isValidPhone(form.mobile)) next.mobile = t('validation.mobileRequired');
    if (form.email.trim() && !isValidEmail(form.email)) next.email = t('validation.emailInvalid');
    if (!form.village.trim()) next.village = t('validation.villageRequired');
    if (!form.district.trim()) next.district = t('validation.districtRequired');
    if (!form.state.trim()) next.state = t('validation.stateRequired');
    if (!isLanguage(form.preferredLanguage)) next.preferredLanguage = t('validation.languageRequired');
    const experience = Number(form.farmingExperience);
    if (
      !form.farmingExperience.trim() ||
      Number.isNaN(experience) ||
      experience < 0 ||
      experience > 80
    ) {
      next.farmingExperience = t('validation.experience');
    }
    return next;
  };

  const handleReset = () => {
    setForm(buildForm());
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast(t('validation.fixErrors'), 'error');
      return;
    }
    const input: FarmerProfileInput = {
      fullName: form.fullName,
      mobile: form.mobile,
      email: form.email,
      village: form.village,
      district: form.district,
      state: form.state,
      preferredLanguage: form.preferredLanguage,
      farmingExperience: Number(form.farmingExperience),
      mainCrops: form.mainCrops,
      photoUrl: form.photoUrl,
    };
    setSaving(true);
    try {
      const updated = await updateFarmerProfile(farmer.id, input);
      syncSession(updated);
      if (updated.preferredLanguage !== i18n.resolvedLanguage) {
        changeLanguage(updated.preferredLanguage);
      }
      setForm({
        fullName: updated.fullName,
        mobile: updated.mobile,
        email: updated.email,
        village: updated.village,
        district: updated.district,
        state: updated.state,
        preferredLanguage: updated.preferredLanguage,
        farmingExperience: String(updated.farmingExperience),
        mainCrops: updated.mainCrops,
        photoUrl: updated.photoUrl,
      });
      setErrors({});
      toast(t('profile.savedToast'));
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      if (code === 'mobileExists') {
        setErrors({ mobile: t('errors.mobileExists') });
      } else if (code === 'emailExists') {
        setErrors({ email: t('errors.emailExists') });
      }
      toast(t(code === 'mobileExists' || code === 'emailExists' ? `errors.${code}` : 'errors.generic'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title={t('profile.title')} description={t('profile.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="card p-5 text-center sm:p-6">
            {farmer.photoUrl ? (
              <img
                src={farmer.photoUrl}
                alt={farmer.fullName}
                className="mx-auto h-28 w-28 rounded-full border-4 border-white object-cover shadow-card"
              />
            ) : (
              <span className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-primary-100 text-3xl font-extrabold text-primary">
                {initials(farmer.fullName)}
              </span>
            )}
            <h2 className="mt-4 text-xl font-extrabold tracking-tight text-ink">{farmer.fullName}</h2>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {farmer.village}, {farmer.district}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <Badge tone="green" icon={<BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
                {t('settings.farmerRoleValue')}
              </Badge>
              <Badge tone={farmer.active ? 'lime' : 'red'} dot>
                {farmer.active ? t('profile.accountActive') : t('profile.accountInactive')}
              </Badge>
            </div>

            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-left">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                    {t('adminFarmers.joined')}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink">
                    {t('profile.memberSince', { date: formatDate(farmer.createdAt, language) })}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                    {t('profile.experienceLabel')}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink">
                    {farmer.farmingExperience} {t('units.years')}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                  <Languages className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                    {t('common.language')}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink">
                    {LANGUAGES.find((item) => item.code === farmer.preferredLanguage)?.native ??
                      'English'}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 border-t border-line pt-5 text-left">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                {t('profile.cropsLabel')}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {farmer.mainCrops.length > 0 ? (
                  farmer.mainCrops.map((crop) => (
                    <span
                      key={crop}
                      className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-1 text-xs font-semibold text-primary-700"
                    >
                      {crop}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted">{t('profile.noCrops')}</span>
                )}
              </div>
            </div>
          </section>
        </aside>

        <section className="card min-w-0 p-5 sm:p-6">
          <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
            {t('profile.formTitle')}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-6">
            <FormField
              label={t('profile.photo')}
              optional
              optionalLabel={t('common.optional')}
              hint={t('profile.photoHelp')}
            >
              <PhotoPicker
                shape="avatar"
                value={form.photoUrl}
                onChange={(value) => updateField('photoUrl', value)}
                showSamples={false}
                labels={{
                  upload: t('profile.choosePhoto'),
                  change: t('profile.photoChange'),
                  remove: t('profile.photoRemove'),
                }}
              />
            </FormField>

            <div className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2 sm:gap-5">
              <FormField
                label={t('common.fullName')}
                htmlFor="profile-name"
                required
                error={errors.fullName}
              >
                <Input
                  id="profile-name"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(event) => updateField('fullName', event.target.value)}
                  error={Boolean(errors.fullName)}
                />
              </FormField>

              <FormField
                label={t('common.mobile')}
                htmlFor="profile-mobile"
                required
                error={errors.mobile}
                hint={t('profile.mobileHelp')}
              >
                <Input
                  id="profile-mobile"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.mobile}
                  onChange={(event) => updateField('mobile', event.target.value)}
                  error={Boolean(errors.mobile)}
                />
              </FormField>

              <FormField
                label={t('common.email')}
                htmlFor="profile-email"
                error={errors.email}
                optional
                optionalLabel={t('common.optional')}
                className="sm:col-span-2"
              >
                <Input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  placeholder={t('auth.emailPh')}
                  error={Boolean(errors.email)}
                />
              </FormField>

              <FormField
                label={t('common.village')}
                htmlFor="profile-village"
                required
                error={errors.village}
              >
                <Select
                  id="profile-village"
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
                htmlFor="profile-district"
                required
                error={errors.district}
              >
                <Select
                  id="profile-district"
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

              <FormField
                label={t('common.state')}
                htmlFor="profile-state"
                required
                error={errors.state}
              >
                <Input
                  id="profile-state"
                  autoComplete="address-level1"
                  value={form.state}
                  onChange={(event) => updateField('state', event.target.value)}
                  error={Boolean(errors.state)}
                />
              </FormField>

              <FormField
                label={t('profile.experience')}
                htmlFor="profile-experience"
                required
                error={errors.farmingExperience}
              >
                <div className="relative">
                  <Input
                    id="profile-experience"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="80"
                    step="1"
                    value={form.farmingExperience}
                    onChange={(event) => updateField('farmingExperience', event.target.value)}
                    error={Boolean(errors.farmingExperience)}
                    className="pr-16"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-muted">
                    {t('units.years')}
                  </span>
                </div>
              </FormField>

              <FormField
                label={t('common.language')}
                htmlFor="profile-language"
                required
                error={errors.preferredLanguage}
                hint={t('profile.languageHelp')}
              >
                <Select
                  id="profile-language"
                  value={form.preferredLanguage}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (isLanguage(value)) updateField('preferredLanguage', value);
                  }}
                  error={Boolean(errors.preferredLanguage)}
                >
                  {LANGUAGES.map((item) => (
                    <option key={item.code} value={item.code} lang={item.code}>
                      {item.native}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label={t('profile.mainCrops')}
                hint={t('profile.mainCropsHelp')}
                className="sm:col-span-2"
              >
                <div className="flex flex-wrap gap-2" role="group" aria-label={t('profile.mainCrops')}>
                  {cropOptions.map((crop) => {
                    const selected = form.mainCrops.includes(crop);
                    return (
                      <button
                        key={crop}
                        type="button"
                        onClick={() => toggleCrop(crop)}
                        aria-pressed={selected}
                        className={clsx(
                          'rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                          selected
                            ? 'border-primary bg-primary text-white shadow-soft'
                            : 'border-line bg-white text-slate-600 hover:border-primary-200 hover:bg-primary-50/60 hover:text-primary',
                        )}
                      >
                        {crop}
                      </button>
                    );
                  })}
                </div>
              </FormField>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={handleReset}
                disabled={saving}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                {t('profile.reset')}
              </Button>
              <Button
                type="submit"
                loading={saving}
                leftIcon={!saving ? <Save className="h-4 w-4" aria-hidden="true" /> : undefined}
              >
                {saving ? t('profile.saving') : t('profile.save')}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

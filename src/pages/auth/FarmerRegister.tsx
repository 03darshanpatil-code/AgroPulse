import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, UserPlus } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/Field';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { DISTRICTS, LANGUAGES, LOCATIONS } from '../../data/constants';
import { changeLanguage, isLanguage } from '../../i18n';
import { ServiceError } from '../../services/storage';
import type { Language } from '../../types';
import { isValidEmail, isValidPhone } from '../../utils/format';

interface RegisterForm {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
  confirmPassword: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: Language;
}

type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;

export default function FarmerRegister() {
  const { t, i18n } = useTranslation();
  const { session, registerFarmer } = useAuth();
  const { refresh } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const initialLanguage: Language = isLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : isLanguage(i18n.language)
      ? i18n.language
      : 'en';

  const [form, setForm] = useState<RegisterForm>({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    village: '',
    district: '',
    state: 'Karnataka',
    preferredLanguage: initialLanguage,
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/app'} replace />;
  }

  const updateField = <K extends keyof RegisterForm>(field: K, value: RegisterForm[K]) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'village') {
        const known = LOCATIONS.find((location) => location.name === value);
        if (known) next.district = known.district;
      }
      return next;
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError('');
  };

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    if (form.fullName.trim().length < 3) next.fullName = t('validation.nameRequired');
    if (!isValidPhone(form.mobile)) next.mobile = t('validation.mobileRequired');
    if (form.email.trim() && !isValidEmail(form.email)) next.email = t('validation.emailInvalid');
    if (form.password.length < 6) next.password = t('validation.passwordRequired');
    if (!form.confirmPassword) next.confirmPassword = t('validation.confirmRequired');
    else if (form.confirmPassword !== form.password) next.confirmPassword = t('validation.passwordMismatch');
    if (!form.village.trim()) next.village = t('validation.villageRequired');
    if (!form.district.trim()) next.district = t('validation.districtRequired');
    if (!form.state.trim()) next.state = t('validation.stateRequired');
    if (!isLanguage(form.preferredLanguage)) next.preferredLanguage = t('validation.languageRequired');
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast(t('validation.fixErrors'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      const farmer = await registerFarmer({
        fullName: form.fullName,
        mobile: form.mobile,
        email: form.email,
        password: form.password,
        village: form.village,
        district: form.district,
        state: form.state,
        preferredLanguage: form.preferredLanguage,
      });
      await refresh();
      changeLanguage(form.preferredLanguage);
      const firstName = farmer.fullName.split(/\s+/)[0] || farmer.fullName;
      toast(i18n.getFixedT(form.preferredLanguage)('auth.registerSuccess', { name: firstName }));
      navigate('/app', { replace: true });
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      if (code === 'mobileExists') {
        setErrors((current) => ({ ...current, mobile: t('errors.mobileExists') }));
      } else if (code === 'emailExists') {
        setErrors((current) => ({ ...current, email: t('errors.emailExists') }));
      } else {
        setFormError(t('errors.generic'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSub')}
      wide
    >
      <div className="rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={t('common.fullName')}
              htmlFor="register-name"
              required
              error={errors.fullName}
              className="sm:col-span-2"
            >
              <Input
                id="register-name"
                autoComplete="name"
                value={form.fullName}
                onChange={(event) => updateField('fullName', event.target.value)}
                placeholder={t('auth.fullNamePh')}
                error={Boolean(errors.fullName)}
              />
            </FormField>

            <FormField label={t('common.mobile')} htmlFor="register-mobile" required error={errors.mobile}>
              <Input
                id="register-mobile"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={16}
                value={form.mobile}
                onChange={(event) => updateField('mobile', event.target.value)}
                placeholder={t('auth.mobilePh')}
                error={Boolean(errors.mobile)}
              />
            </FormField>

            <FormField label={t('auth.emailOptional')} htmlFor="register-email" error={errors.email}>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                placeholder={t('auth.emailPh')}
                error={Boolean(errors.email)}
              />
            </FormField>

            <FormField label={t('common.password')} htmlFor="register-password" required error={errors.password}>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => updateField('password', event.target.value)}
                placeholder={t('auth.passwordPhRegister')}
                error={Boolean(errors.password)}
              />
            </FormField>

            <FormField
              label={t('common.confirmPassword')}
              htmlFor="register-confirm"
              required
              error={errors.confirmPassword}
            >
              <Input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(event) => updateField('confirmPassword', event.target.value)}
                placeholder={t('auth.confirmPh')}
                error={Boolean(errors.confirmPassword)}
              />
            </FormField>

            <FormField
              label={t('common.village')}
              htmlFor="register-village"
              required
              hint={t('auth.villageHelp')}
              error={errors.village}
            >
              <Select
                id="register-village"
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

            <FormField label={t('common.district')} htmlFor="register-district" required error={errors.district}>
              <Select
                id="register-district"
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

            <FormField label={t('common.state')} htmlFor="register-state" required error={errors.state}>
              <Input
                id="register-state"
                autoComplete="address-level1"
                value={form.state}
                onChange={(event) => updateField('state', event.target.value)}
                error={Boolean(errors.state)}
              />
            </FormField>

            <FormField
              label={t('common.language')}
              htmlFor="register-language"
              required
              error={errors.preferredLanguage}
            >
              <Select
                id="register-language"
                value={form.preferredLanguage}
                onChange={(event) => {
                  const value = event.target.value;
                  if (isLanguage(value)) updateField('preferredLanguage', value);
                }}
                error={Boolean(errors.preferredLanguage)}
              >
                {LANGUAGES.map((language) => (
                  <option key={language.code} value={language.code} lang={language.code}>
                    {language.native}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={submitting}
            leftIcon={!submitting ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : undefined}
          >
            {submitting ? t('auth.registering') : t('auth.submitRegister')}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-bold text-primary transition hover:text-primary-700">
            {t('auth.loginLink')}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

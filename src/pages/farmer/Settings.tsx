import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Check,
  Info,
  KeyRound,
  Languages,
  LogOut,
  Pencil,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClasses } from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { authService, ServiceError } from '../../services';
import { LANGUAGES } from '../../data/constants';
import i18n, { changeLanguage, languageLabel } from '../../i18n';
import type { Language } from '../../types';
import { formatPhoneDisplay } from '../../utils/format';

export default function Settings() {
  const { t, i18n: i18nInstance } = useTranslation();
  const { session, logout } = useAuth();
  const { farmers, updateFarmerProfile } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  const farmer = farmers.find((item) => item.id === session?.userId);
  const fullName = farmer?.fullName ?? session?.name ?? '';
  const email = farmer?.email ?? session?.email ?? '';
  const currentLanguage = (i18nInstance.resolvedLanguage ??
    i18nInstance.language ??
    'en') as Language;

  const handleLanguage = (language: Language) => {
    if (language === currentLanguage) return;
    const translate = i18n.getFixedT(language);
    const nativeName = languageLabel(language);
    toast(translate('settings.languageSaved', { language: nativeName }));
    changeLanguage(language);
    if (farmer) {
      void updateFarmerProfile(farmer.id, {
        fullName: farmer.fullName,
        mobile: farmer.mobile,
        email: farmer.email,
        village: farmer.village,
        district: farmer.district,
        state: farmer.state,
        preferredLanguage: language,
        farmingExperience: farmer.farmingExperience,
        mainCrops: farmer.mainCrops,
        photoUrl: farmer.photoUrl,
      }).catch(() => undefined);
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError('');
    if (!currentPassword) {
      setPasswordError(t('settings.currentPasswordWrong'));
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError(t('validation.newPassword'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('validation.passwordMismatch'));
      return;
    }
    setPasswordBusy(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      toast(t('settings.passwordChanged'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      if (code === 'invalidCurrentPassword') setPasswordError(t('settings.currentPasswordWrong'));
      else if (code === 'requiredFields') setPasswordError(t('validation.newPassword'));
      else if (code === 'network') setPasswordError(t('errors.network'));
      else if (code === 'unauthorized') {
        setPasswordError(t('errors.generic'));
      } else setPasswordError(t('errors.generic'));
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast(t('layout.loggedOut'), 'info');
    navigate('/');
  };

  return (
    <div>
      <PageHeader title={t('settings.title')} description={t('settings.subtitle')} />

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm leading-relaxed text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t('settings.demoNote')}</p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                {t('settings.accountTitle')}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{t('settings.accountDesc')}</p>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-line border-y border-line">
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('settings.fullName')}</dt>
              <dd className="min-w-0 break-words text-right text-sm font-semibold text-ink">
                {fullName}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('settings.mobile')}</dt>
              <dd className="min-w-0 break-words text-right text-sm font-semibold text-ink">
                {farmer ? formatPhoneDisplay(farmer.mobile) : t('common.notProvided')}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('settings.email')}</dt>
              <dd className="min-w-0 break-words text-right text-sm font-semibold text-ink">
                {email || t('common.notProvided')}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('settings.accountType')}</dt>
              <dd className="text-right">
                <Badge tone="green" icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}>
                  {t('settings.farmerRoleValue')}
                </Badge>
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('settings.accountStatus')}</dt>
              <dd className="text-right">
                <Badge tone={farmer?.active === false ? 'red' : 'lime'} dot>
                  {farmer?.active === false
                    ? t('settings.inactiveValue')
                    : t('settings.activeValue')}
                </Badge>
              </dd>
            </div>
          </dl>

          <Link
            to="/app/profile"
            className={buttonClasses({ variant: 'secondary', size: 'md', className: 'mt-5' })}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            {t('settings.editProfile')}
          </Link>
        </section>

        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-light text-accent-dark">
              <Languages className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                {t('settings.languageTitle')}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {t('settings.languageDesc')}
              </p>
            </div>
          </div>

          <div
            className="mt-5 grid gap-2.5 sm:grid-cols-2"
            role="group"
            aria-label={t('settings.selectLanguage')}
          >
            {LANGUAGES.map((language) => {
              const active = language.code === currentLanguage;
              return (
                <button
                  key={language.code}
                  type="button"
                  onClick={() => handleLanguage(language.code)}
                  aria-pressed={active}
                  className={clsx(
                    'flex items-center gap-3 rounded-2xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                    active
                      ? 'border-primary bg-primary-50/80 shadow-soft ring-1 ring-primary/20'
                      : 'border-line bg-white hover:border-primary-200 hover:bg-surface',
                  )}
                >
                  <span
                    className={clsx(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold',
                      active ? 'bg-primary text-white' : 'bg-surface text-primary',
                    )}
                    aria-hidden="true"
                  >
                    {language.native.slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-sm font-bold text-ink"
                      lang={language.code}
                    >
                      {language.native}
                    </span>
                    <span className="block truncate text-xs text-muted">{language.english}</span>
                  </span>
                  {active && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-4 rounded-xl bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted">
            {t('settings.languageNote')}
          </p>
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="change-password-title">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="change-password-title" className="text-base font-bold tracking-tight text-ink sm:text-lg">
              {t('settings.passwordTitle')}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{t('settings.passwordDesc')}</p>
          </div>
        </div>
        <form onSubmit={handleChangePassword} noValidate className="mt-5 space-y-4">
          {passwordError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{passwordError}</span>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            <FormField label={t('settings.currentPassword')} htmlFor="settings-current-password" required>
              <Input
                id="settings-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </FormField>
            <FormField label={t('settings.newPassword')} htmlFor="settings-new-password" required>
              <Input
                id="settings-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder={t('auth.passwordPhRegister')}
              />
            </FormField>
            <FormField label={t('settings.confirmNewPassword')} htmlFor="settings-confirm-password" required>
              <Input
                id="settings-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={t('auth.confirmPh')}
              />
            </FormField>
          </div>
          <Button type="submit" loading={passwordBusy} leftIcon={!passwordBusy ? <KeyRound className="h-4 w-4" aria-hidden="true" /> : undefined}>
            {passwordBusy ? t('settings.changingPassword') : t('settings.changePassword')}
          </Button>
        </form>
      </section>

      <section className="card mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-ink">
              {t('settings.logoutTitle')}
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              {t('settings.logoutDesc')}
            </p>
          </div>
        </div>
        <Button
          variant="dangerOutline"
          onClick={handleLogout}
          leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          className="shrink-0"
        >
          {t('settings.logoutBtn')}
        </Button>
      </section>
    </div>
  );
}

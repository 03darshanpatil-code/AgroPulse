import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, KeyRound, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService, ServiceError } from '../../services';

export default function AdminSettings() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { toast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!currentPassword) {
      setError(t('settings.currentPasswordWrong'));
      return;
    }
    if (newPassword.length < 8) {
      setError(t('settings.adminPasswordRule'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('validation.passwordMismatch'));
      return;
    }
    setBusy(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      toast(t('settings.passwordChanged'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      if (code === 'invalidCurrentPassword') setError(t('settings.currentPasswordWrong'));
      else if (code === 'requiredFields') setError(t('settings.adminPasswordRule'));
      else if (code === 'network') setError(t('errors.network'));
      else if (code === 'unauthorized') setError(t('errors.generic'));
      else setError(t('errors.generic'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title={t('adminSettings.title')} description={t('adminSettings.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="card min-w-0 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
              {t('adminSettings.accountTitle')}
            </h2>
          </div>
          <dl className="mt-5 divide-y divide-line border-y border-line">
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('adminAuth.email')}</dt>
              <dd className="min-w-0 break-all text-right text-sm font-semibold text-ink">
                {session?.email || '—'}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-3.5">
              <dt className="text-sm text-muted">{t('adminAuth.restricted')}</dt>
              <dd className="min-w-0 text-right text-sm font-semibold text-ink">{session?.name || '—'}</dd>
            </div>
          </dl>
          <p className="mt-4 rounded-xl bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted">
            {t('adminSettings.securityNote')}
          </p>
        </section>

        <section className="card min-w-0 p-5 sm:p-6" aria-labelledby="admin-change-password-title">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
              <KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="admin-change-password-title"
                className="text-base font-bold tracking-tight text-ink sm:text-lg"
              >
                {t('settings.passwordTitle')}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{t('settings.adminPasswordDesc')}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            <FormField label={t('settings.currentPassword')} htmlFor="admin-current-password" required>
              <Input
                id="admin-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('settings.newPassword')}
                htmlFor="admin-new-password"
                required
                hint={t('settings.adminPasswordRule')}
              >
                <Input
                  id="admin-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
              </FormField>
              <FormField label={t('settings.confirmNewPassword')} htmlFor="admin-confirm-password" required>
                <Input
                  id="admin-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder={t('auth.confirmPh')}
                />
              </FormField>
            </div>
            <Button
              type="submit"
              loading={busy}
              leftIcon={!busy ? <KeyRound className="h-4 w-4" aria-hidden="true" /> : undefined}
            >
              {busy ? t('settings.changingPassword') : t('settings.changePassword')}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}

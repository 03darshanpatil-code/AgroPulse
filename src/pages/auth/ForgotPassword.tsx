import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button, buttonClasses } from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/Field';
import { authService, ServiceError } from '../../services';

type Step = 'identify' | 'done';

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('identify');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const title = step === 'identify' ? t('auth.forgotTitle') : t('auth.requestSentTitle');
  const subtitle = step === 'identify' ? t('auth.forgotSub') : t('auth.requestSentDesc');

  const handleIdentify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError(t('validation.identifier'));
      return;
    }
    setSubmitting(true);
    try {
      await authService.requestPasswordReset(identifier);
      setStep('done');
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      setError(
        code === 'network'
          ? t('errors.network')
          : code === 'requiredFields'
            ? t('validation.identifier')
            : t('errors.generic'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title={title} subtitle={subtitle}>
      <div className="rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6">
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {step === 'identify' && (
          <form onSubmit={handleIdentify} noValidate className="space-y-4">
            <FormField label={t('auth.identifier')} htmlFor="forgot-identifier" required>
              <Input
                id="forgot-identifier"
                autoComplete="username"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder={t('auth.identifierPh')}
              />
            </FormField>
            <p className="rounded-xl bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted">
              {t('auth.forgotRequestNote')}
            </p>
            <Button
              type="submit"
              fullWidth
              loading={submitting}
              rightIcon={!submitting ? <KeyRound className="h-4 w-4" aria-hidden="true" /> : undefined}
            >
              {submitting ? t('auth.sendingRequest') : t('auth.sendRequestBtn')}
            </Button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">{t('auth.requestSentDesc')}</p>
            <Link
              to="/login"
              className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true, className: 'mt-5' })}
            >
              {t('auth.backLogin')}
            </Link>
          </div>
        )}
      </div>

      {step !== 'done' && (
        <p className="mt-5 text-center text-sm text-muted">
          {t('auth.remembered')}{' '}
          <Link to="/login" className="font-bold text-primary transition hover:text-primary-700">
            {t('auth.backLogin')}
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}

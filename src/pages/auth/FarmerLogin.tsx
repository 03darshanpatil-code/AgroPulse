import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FlaskConical,
  LogIn,
  Wand2,
} from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/Field';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEMO_FARMER_CREDENTIALS } from '../../data/constants';
import { ServiceError } from '../../services/storage';

export default function FarmerLogin() {
  const { t } = useTranslation();
  const { session, loginFarmer } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (session) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/app'} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError(t('validation.contactRequired'));
      return;
    }
    if (!password) {
      setError(t('validation.passwordRequired'));
      return;
    }
    setSubmitting(true);
    try {
      const farmer = await loginFarmer(identifier, password);
      const firstName = farmer.fullName.split(/\s+/)[0] || farmer.fullName;
      toast(t('auth.loginSuccess', { name: firstName }));
      navigate(from && from.startsWith('/app') ? from : '/app', { replace: true });
    } catch (caught) {
      const code = caught instanceof ServiceError ? caught.code : 'generic';
      const key = ['invalidCredentials', 'accountInactive'].includes(code) ? code : 'generic';
      setError(t(`errors.${key}`));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setIdentifier(DEMO_FARMER_CREDENTIALS.email);
    setPassword(DEMO_FARMER_CREDENTIALS.password);
    setError('');
  };

  return (
    <AuthLayout title={t('auth.loginTitle')} subtitle={t('auth.loginSub')}>
      <div className="rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <FormField label={t('auth.identifier')} htmlFor="login-identifier" required>
            <Input
              id="login-identifier"
              name="identifier"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={t('auth.identifierPh')}
            />
          </FormField>

          <FormField label={t('common.password')} htmlFor="login-password" required>
            <div className="relative">
              <Input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t('auth.passwordPh')}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((show) => !show)}
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:bg-surface hover:text-ink"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </FormField>

          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-primary transition hover:text-primary-700"
            >
              {t('auth.forgot')}
            </Link>
          </div>

          <Button
            type="submit"
            fullWidth
            loading={submitting}
            leftIcon={!submitting ? <LogIn className="h-4 w-4" aria-hidden="true" /> : undefined}
          >
            {submitting ? t('auth.loggingIn') : t('auth.loginBtn')}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-bold text-primary transition hover:text-primary-700">
            {t('auth.createAccount')}
          </Link>
        </p>
      </div>

      <div className="mt-4 rounded-3xl border border-primary-200 bg-primary-50/70 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink">{t('auth.demoFarmerTitle')}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{t('auth.demoFarmerHint')}</p>
            <dl className="mt-3 grid gap-1.5 text-xs text-slate-700 sm:grid-cols-[auto_1fr] sm:gap-x-3">
              <dt className="font-semibold text-muted">{t('common.email')}</dt>
              <dd className="break-all font-mono">{DEMO_FARMER_CREDENTIALS.email}</dd>
              <dt className="font-semibold text-muted">{t('common.mobile')}</dt>
              <dd className="font-mono">{DEMO_FARMER_CREDENTIALS.mobile}</dd>
              <dt className="font-semibold text-muted">{t('common.password')}</dt>
              <dd className="font-mono">{DEMO_FARMER_CREDENTIALS.password}</dd>
            </dl>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={fillDemo}
              leftIcon={<Wand2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('auth.useDemo')}
            </Button>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}

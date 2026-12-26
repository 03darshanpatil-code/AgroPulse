import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/Field';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ServiceError } from '../../services/storage';

export default function AdminLogin() {
  const { t } = useTranslation();
  const { session, loginAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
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
    if (!email.trim() || !password) {
      setError(t('errors.invalidCredentials'));
      return;
    }
    setSubmitting(true);
    try {
      await loginAdmin(email, password);
      toast(t('adminAuth.success'));
      navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true });
    } catch (caught) {
      setError(
        caught instanceof ServiceError && caught.code === 'invalidCredentials'
          ? t('errors.invalidCredentials')
          : t('errors.generic'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout side="admin" title={t('adminAuth.title')} subtitle={t('adminAuth.sub')}>
      <div className="rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('adminAuth.restricted')}
        </div>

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

          <FormField label={t('adminAuth.email')} htmlFor="admin-email" required>
            <Input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@agropulse.in"
            />
          </FormField>

          <FormField label={t('common.password')} htmlFor="admin-password" required>
            <div className="relative">
              <Input
                id="admin-password"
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

          <Button
            type="submit"
            fullWidth
            loading={submitting}
            leftIcon={!submitting ? <LogIn className="h-4 w-4" aria-hidden="true" /> : undefined}
          >
            {submitting ? t('adminAuth.loggingIn') : t('adminAuth.login')}
          </Button>
        </form>
      </div>

      <p className="mt-5 text-center text-sm text-muted">
        {t('adminAuth.notFarmer')}{' '}
        <Link to="/login" className="font-bold text-primary transition hover:text-primary-700">
          {t('adminAuth.farmerLogin')}
        </Link>
      </p>
    </AuthLayout>
  );
}

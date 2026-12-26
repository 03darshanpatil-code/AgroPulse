import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function SessionLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-live="polite">
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
    </div>
  );
}

export function RequireFarmer() {
  const { session, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <SessionLoading />;
  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  if (session.role !== 'farmer') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { session, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <SessionLoading />;
  if (!session) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  if (session.role !== 'admin') return <Navigate to="/app" replace />;
  return <Outlet />;
}

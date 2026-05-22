import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context';
import { useLanguage } from '@/context';
import type { ReactNode } from 'react';

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  if (isLoading) return <div className="page"><p>{t('common.loading')}</p></div>;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  return <>{children}</>;
}

/** Redirects authenticated users away from guest-only pages (login, register). */
export function GuestRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useLanguage();
  if (isLoading) return <div className="page"><p>{t('common.loading')}</p></div>;
  if (isAuthenticated) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  if (isLoading) return <div className="page"><p>{t('common.loading')}</p></div>;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (user?.role !== 'admin') return (
    <div className="page">
      <div className="dash-empty">
        <h2>{t('protected.accessDenied')}</h2>
        <p>{t('protected.noPermission')}</p>
        <a href="/" className="btn btn-primary">{t('protected.backHome')}</a>
      </div>
    </div>
  );
  return <>{children}</>;
}

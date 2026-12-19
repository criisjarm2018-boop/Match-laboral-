import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types/models';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { firebaseUser, account, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
          Verificando tu sesión...
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/acceso?modo=login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && account && !allowedRoles.includes(account.role)) {
    return <Navigate to="/panel" replace />;
  }

  return <>{children}</>;
}

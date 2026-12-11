import type { ReactNode } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import type { UserRole } from '@/api/types';
import { useAuth } from './AuthContext';

export interface RouteGuardProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function RouteGuard({ allowedRoles, children }: RouteGuardProps) {
  const { user } = useAuth();
  const location = useLocation();
  const { eventId } = useParams<{ eventId?: string }>();

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    const eventQuery = eventId ? `&event=${encodeURIComponent(eventId)}` : '';
    return <Navigate to={`/login?redirect=${redirect}${eventQuery}`} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    if (user.role === 'TEAM') {
      if (eventId) {
        return <Navigate to={`/e/${eventId}/team`} replace />;
      }
      return <Navigate to="/dashboard" replace />;
    }
    // AUDIENCE or PARTICIPANT cannot open organiser routes
    if (eventId) {
      return <Navigate to={`/e/${eventId}`} replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ROLE_HOME } from '../lib/constants';
import LoadingScreen from './LoadingScreen';

/**
 * Role-Based Access Control guard for private routes.
 * - Anonymous visitors are sent to /auth with a safe same-origin return path.
 * - Signed-in users with the wrong role are redirected to their own dashboard.
 */
export default function ProtectedRoute({ roles, children }) {
  const { ready, user } = useApp();
  const location = useLocation();

  if (!ready) return <LoadingScreen />;

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/auth?redirect=${encodeURIComponent(returnTo)}&reason=auth`}
        replace
        state={{ from: returnTo }}
      />
    );
  }

  if (!roles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || '/'} replace state={{ denied: true }} />;
  }

  return children;
}

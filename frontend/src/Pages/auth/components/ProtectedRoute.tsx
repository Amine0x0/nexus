import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../../context/auth/AuthContext';
import type { Role } from '../../../types/auth/auth';

export default function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();

  if (loading) return null; // or a spinner
  if (!user) return <Navigate to="/auth" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
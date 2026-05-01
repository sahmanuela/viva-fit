import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useStore } from '../store';
import type { Role } from '../types';

const ROLE_HOME: Record<Role, string> = {
  student: '/aluno',
  trainer: '/trainer',
  admin: '/admin',
};

export function RoleGuard({
  role,
  children,
}: {
  role: Role;
  children: ReactNode;
}) {
  const session = useStore(s => s.session);
  if (!session.current_role || !session.current_user_id) {
    return <Navigate to="/login" replace />;
  }
  if (session.current_role !== role) {
    return <Navigate to={ROLE_HOME[session.current_role]} replace />;
  }
  return <>{children}</>;
}

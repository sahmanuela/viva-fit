import { Navigate, Outlet } from 'react-router-dom';
import { useStore } from '../store';
import { RoleNav } from './RoleNav';
import { RoleSwitcher } from './RoleSwitcher';
import { ToastHost } from '../components/ToastHost';
import { NotificationBell } from '../components/NotificationCenter';

export function AppShell() {
  const session = useStore(s => s.session);
  const studio = useStore(s => s.studio);

  if (!session.current_user_id || !session.current_role) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="app-shell">
      <RoleNav
        role={session.current_role}
        variant="side"
        studioName={studio.name}
      />

      <header className="app-header">
        <span className="app-header-brand">{studio.name}</span>
        <div className="row" style={{ gap: 'var(--space-sm)' }}>
          <NotificationBell />
          <RoleSwitcher />
        </div>
      </header>

      <ToastHost />

      <main className="app-main">
        <Outlet />
      </main>

      <RoleNav role={session.current_role} variant="bottom" />
    </div>
  );
}

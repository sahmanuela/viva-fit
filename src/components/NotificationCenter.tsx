import { Bell } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useStore } from '../store';
import type { Notification } from '../types';

function shortAgo(iso: string): string {
  return formatDistanceToNow(parseISO(iso), {
    addSuffix: true,
    locale: ptBR,
  });
}

export function NotificationBell() {
  const session = useStore(s => s.session);
  const notifications = useStore(s => s.notifications);
  const [open, setOpen] = useState(false);

  if (!session.current_user_id) return null;

  const mine = notifications
    .filter(n => n.recipient_id === session.current_user_id)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 20);
  const unread = mine.filter(n => !n.read).length;

  return (
    <>
      <button
        type="button"
        className="notif-bell"
        onClick={() => setOpen(true)}
        aria-label={
          unread === 0
            ? 'Abrir notificações'
            : `Abrir notificações (${unread} não lida${unread === 1 ? '' : 's'})`
        }
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="notif-bell-badge" aria-hidden="true">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <NotificationSheet
          notifications={mine}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function NotificationSheet({
  notifications,
  onClose,
}: {
  notifications: Notification[];
  onClose: () => void;
}) {
  const session = useStore(s => s.session);
  const markRead = useStore(s => s.markNotificationRead);
  const markAllRead = useStore(s => s.markAllNotificationsRead);

  // Rendered via portal so it escapes the sticky header's stacking context
  // and can sit above the bottom nav.
  return createPortal(
    <>
      <div
        className="sheet-overlay notif-overlay"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="sheet notif-popover"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notif-title"
      >
        <div className="sheet-handle notif-handle" aria-hidden="true" />
        <div className="row-between">
          <div>
            <p className="text-micro">Notificações</p>
            <h2 id="notif-title" style={{ marginTop: 'var(--space-xs)' }}>
              Atualizações
            </h2>
          </div>
          {notifications.some(n => !n.read) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => markAllRead(session.current_user_id!)}
            >
              Marcar todas
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p
            className="text-small text-muted"
            style={{ marginTop: 'var(--space-lg)', textAlign: 'center' }}
          >
            Sem notificações até o momento.
          </p>
        ) : (
          <div style={{ marginTop: 'var(--space-md)' }}>
            {notifications.map(n => (
              <button
                key={n.id}
                type="button"
                onClick={() => markRead(n.id)}
                className="notif-item"
                aria-label={`${n.title} — ${n.read ? 'lida' : 'não lida'}`}
              >
                {!n.read && (
                  <span className="notif-dot" aria-hidden="true" />
                )}
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <p
                    style={{
                      fontWeight: n.read ? 400 : 500,
                      fontSize: 14,
                    }}
                  >
                    {n.title}
                  </p>
                  <p
                    className="text-small text-muted"
                    style={{ marginTop: 2 }}
                  >
                    {n.body}
                  </p>
                  <p
                    className="text-micro"
                    style={{
                      marginTop: 4,
                      letterSpacing: 0,
                      textTransform: 'none',
                      fontWeight: 400,
                    }}
                  >
                    {shortAgo(n.timestamp)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </>,
    document.body,
  );
}

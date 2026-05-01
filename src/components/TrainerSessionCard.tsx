import { useNavigate } from 'react-router-dom';
import {
  differenceInCalendarDays,
  format,
  getDate,
  parseISO,
  startOfDay,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useStore } from '../store';
import { formatTime, formatWeekdayShort } from '../lib/format';
import type { TrainerSession } from '../lib/trainer';
import { Avatar } from './Avatar';

type Props = {
  session: TrainerSession;
  showEnrolled?: boolean;
};

function badgeForFill(enrolled: number, capacity: number): string {
  if (enrolled === 0) return 'badge badge-full';
  if (enrolled === capacity) return 'badge badge-filling';
  return 'badge badge-available';
}

export function TrainerSessionCard({ session, showEnrolled = false }: Props) {
  const navigate = useNavigate();
  const role = useStore(s => s.session.current_role);
  const enrolled = session.enrolled.length;
  const status = session.status;

  function open() {
    const params = new URLSearchParams({ start: session.start });
    const path =
      role === 'admin'
        ? `/admin/trainer/${session.trainer_id}/sessao?${params.toString()}`
        : `/trainer/sessao?${params.toString()}`;
    navigate(path);
  }

  const startDate = parseISO(session.start);
  const today = startOfDay(new Date());
  const isToday =
    differenceInCalendarDays(startOfDay(startDate), today) === 0;
  const dayNum = getDate(startDate);
  const weekdayShort = formatWeekdayShort(session.start).toLowerCase();
  const weekdayLong = format(startDate, 'EEEE', { locale: ptBR }).replace(
    '-feira',
    '',
  );
  const dayMonth = format(startDate, 'd MMMM', { locale: ptBR });

  const isPast = status === 'completed' || status === 'cancelled';
  const isCancelled = status === 'cancelled';
  const isCompleted = status === 'completed';
  const showTodayTag = status === 'upcoming' && isToday;

  const badgeStyle = isCancelled
    ? { background: 'var(--state-cancelled)', color: 'white' }
    : isCompleted
      ? { background: 'var(--primary-100)', color: 'var(--primary-700)' }
      : undefined;

  const weekdayStyle = isCancelled
    ? { color: 'rgba(255, 255, 255, 0.9)' }
    : isCompleted
      ? { color: 'var(--primary-600)' }
      : undefined;

  const statusText = isCancelled ? 'Cancelada' : 'Realizada';
  const statusColor = isCancelled
    ? 'var(--state-cancelled)'
    : 'var(--text-soft)';

  return (
    <button
      type="button"
      className="card booking-card-up trainer-session-card"
      onClick={open}
    >
      <div className="booking-card-up-main">
        <div
          className={`booking-day-badge${showTodayTag ? ' is-today' : ''}`}
          style={badgeStyle}
        >
          <span className="booking-day-badge-num">{dayNum}</span>
          <span
            className="booking-day-badge-weekday"
            style={weekdayStyle}
          >
            {weekdayShort}
          </span>
        </div>
        <div className="booking-card-up-body">
          <div className="booking-card-up-time-row">
            <span className="booking-card-up-time">
              {formatTime(session.start)}
            </span>
            {showTodayTag && (
              <span className="booking-card-up-today">HOJE</span>
            )}
          </div>
          <p className="booking-card-up-trainer">
            {weekdayLong} · {dayMonth}
          </p>
        </div>
        <span
          className={`${badgeForFill(enrolled, session.capacity)} booking-card-up-count`}
        >
          {enrolled}/{session.capacity} inscritos
        </span>
      </div>

      {showEnrolled && !isCancelled && session.enrolled.length > 0 && (
        <>
          <div className="booking-card-up-divider" />
          <p className="text-small text-muted">alunos inscritos</p>
          <div style={{ marginTop: 'var(--space-xs)' }}>
            {session.enrolled.map(e => (
              <div key={e.booking_id} className="session-detail-student">
                <Avatar name={e.student_name} size={44} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: 'var(--text-h3)',
                      fontWeight: 600,
                      lineHeight: 1.2,
                    }}
                  >
                    {e.student_name}
                  </p>
                  <p
                    className="text-small text-muted"
                    style={{
                      marginTop: 'var(--space-xs)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {[e.student_phone, e.student_email]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {isPast &&
        (isCancelled || !(showEnrolled && session.enrolled.length > 0)) && (
          <>
            <div className="booking-card-up-divider" />
            <p className="text-small" style={{ color: statusColor }}>
              {statusText}
            </p>
          </>
        )}
    </button>
  );
}

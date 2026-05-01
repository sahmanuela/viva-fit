import {
  differenceInCalendarDays,
  format,
  getDate,
  parseISO,
  startOfDay,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatTime, formatWeekdayShort } from '../lib/format';
import type { Booking, Trainer } from '../types';

type Mode = 'upcoming' | 'completed' | 'cancelled';

type Props = {
  booking: Booking;
  trainer: Trainer | undefined;
  mode: Mode;
  enrolled?: number;
  onCancel?: () => void;
  onReschedule?: () => void;
};

export function BookingCard({
  booking,
  trainer,
  mode,
  enrolled,
  onCancel,
  onReschedule,
}: Props) {
  const trainerName = trainer?.name ?? 'Trainer';

  if (mode === 'upcoming') {
    return (
      <UpcomingCard
        booking={booking}
        trainerName={trainerName}
        capacity={trainer?.capacity}
        enrolled={enrolled}
        onCancel={onCancel}
        onReschedule={onReschedule}
      />
    );
  }

  return (
    <PastCard booking={booking} trainerName={trainerName} mode={mode} />
  );
}

function PastCard({
  booking,
  trainerName,
  mode,
}: {
  booking: Booking;
  trainerName: string;
  mode: 'completed' | 'cancelled';
}) {
  const date = parseISO(booking.start);
  const weekdayShort = formatWeekdayShort(booking.start).toLowerCase();
  const weekdayLong = format(date, 'EEEE', { locale: ptBR }).replace(
    '-feira',
    '',
  );
  const dayNum = getDate(date);
  const dayMonth = format(date, 'd MMMM', { locale: ptBR });

  const isCompleted = mode === 'completed';
  const cancellation = booking.cancellation;

  const statusText = isCompleted
    ? 'Realizada'
    : cancellation?.initiated_by === 'trainer'
      ? 'Cancelada pela trainer · crédito devolvido'
      : cancellation?.credit_returned
        ? 'Cancelada · crédito devolvido'
        : 'Cancelada · crédito não devolvido';

  const statusColor = isCompleted
    ? 'var(--text-soft)'
    : 'var(--state-cancelled)';

  const badgeStyle = isCompleted
    ? {
        background: 'var(--primary-100)',
        color: 'var(--primary-700)',
      }
    : {
        background: 'var(--state-cancelled)',
        color: 'white',
      };

  const weekdayStyle = isCompleted
    ? { color: 'var(--primary-600)' }
    : { color: 'rgba(255, 255, 255, 0.9)' };

  return (
    <div className="card booking-card-up">
      <div className="booking-card-up-main">
        <div className="booking-day-badge" style={badgeStyle}>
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
              {formatTime(booking.start)}
            </span>
          </div>
          <p className="booking-card-up-trainer">com {trainerName}</p>
        </div>
        <span
          className="text-small text-muted"
          style={{ flexShrink: 0, textAlign: 'right' }}
        >
          {weekdayLong} · {dayMonth}
        </span>
      </div>

      <div className="booking-card-up-divider" />
      <p
        className="text-small"
        style={{ color: statusColor }}
      >
        {statusText}
      </p>
    </div>
  );
}

function UpcomingCard({
  booking,
  trainerName,
  capacity,
  enrolled,
  onCancel,
  onReschedule,
}: {
  booking: Booking;
  trainerName: string;
  capacity?: number;
  enrolled?: number;
  onCancel?: () => void;
  onReschedule?: () => void;
}) {
  const date = parseISO(booking.start);
  const today = startOfDay(new Date());
  const isToday = differenceInCalendarDays(startOfDay(date), today) === 0;
  const weekdayShort = formatWeekdayShort(booking.start).toLowerCase();
  const dayNum = getDate(date);
  const showCount = typeof enrolled === 'number' && typeof capacity === 'number';

  return (
    <div className="card booking-card-up">
      <div className="booking-card-up-main">
        <div className={`booking-day-badge${isToday ? ' is-today' : ''}`}>
          <span className="booking-day-badge-num">{dayNum}</span>
          <span className="booking-day-badge-weekday">{weekdayShort}</span>
        </div>
        <div className="booking-card-up-body">
          <div className="booking-card-up-time-row">
            <span className="booking-card-up-time">
              {formatTime(booking.start)}
            </span>
            {isToday && <span className="booking-card-up-today">HOJE</span>}
          </div>
          <p className="booking-card-up-trainer">com {trainerName}</p>
        </div>
        {showCount && (
          <span className="badge badge-available booking-card-up-count">
            {enrolled}/{capacity} inscritos
          </span>
        )}
      </div>

      {(onReschedule || onCancel) && (
        <>
          <div className="booking-card-up-divider" />
          <div className="booking-card-up-actions">
            {onReschedule && (
              <button
                type="button"
                className="booking-card-up-action"
                onClick={onReschedule}
              >
                remarcar
              </button>
            )}
            {onCancel && (
              <button
                type="button"
                className="booking-card-up-action is-danger"
                onClick={onCancel}
              >
                cancelar
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

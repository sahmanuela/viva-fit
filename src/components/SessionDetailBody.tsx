import type { CSSProperties } from 'react';
import { addDays, parseISO, startOfDay } from 'date-fns';
import { useStore } from '../store';
import { capitalize, formatDate, formatTime } from '../lib/format';
import { getTrainerSessions } from '../lib/trainer';
import { Avatar } from './Avatar';
import type { Cancellation, Trainer } from '../types';

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();
}

type Props = {
  trainer: Trainer;
  start: string;
};

export function SessionDetailBody({ trainer, start }: Props) {
  const bookings = useStore(s => s.bookings);
  const students = useStore(s => s.students);

  const startDate = parseISO(start);
  const dayStart = startOfDay(startDate);
  const dayEnd = addDays(dayStart, 1);

  const sessions = getTrainerSessions({
    trainer,
    bookings,
    students,
    from: dayStart,
    to: dayEnd,
  });
  const found = sessions.find(s => s.start === start);

  if (!found) {
    return (
      <>
        <p className="text-micro">Sessão</p>
        <h1 style={{ marginTop: 'var(--space-xs)' }}>Sessão não encontrada</h1>
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          Pode ter sido cancelada ou movida.
        </p>
      </>
    );
  }

  const trainerCancellation: Cancellation | null =
    found.status === 'cancelled'
      ? (bookings.find(
          b =>
            b.trainer_id === trainer.id &&
            b.start === start &&
            b.cancellation?.initiated_by === 'trainer',
        )?.cancellation ?? null)
      : null;

  const sessionStartMs = parseISO(start).getTime();
  const oneOffReason =
    found.status === 'cancelled'
      ? trainer.one_off_blocks.find(b => {
          const bs = parseISO(b.start).getTime();
          const be = parseISO(b.end).getTime();
          return bs <= sessionStartMs && be > sessionStartMs;
        })?.reason
      : undefined;

  const detailRow: CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 'var(--space-md)',
  };

  const detailLabel: CSSProperties = {
    fontSize: 'var(--text-small)',
    color: 'var(--text-soft)',
  };

  const detailValue: CSSProperties = {
    fontSize: 'var(--text-small)',
    color: 'var(--text)',
    fontWeight: 600,
  };

  return (
    <>
      <div
        className="card"
        style={{
          marginTop: 'var(--space-xl)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-md)',
        }}
      >
        <Avatar
          name={trainer.name}
          photoUrl={trainer.photo_url}
          size={48}
          fontSize={16}
        />
        <div>
          <p className="text-micro">Personal trainer</p>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-h2)',
              fontWeight: 500,
              marginTop: 'var(--space-xs)',
              lineHeight: 1.2,
            }}
          >
            {trainer.name}
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-md)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--space-md)',
          }}
        >
          <span className="text-micro">Status</span>
          {found.status === 'cancelled' ? (
            <span className="badge badge-cancelled">
              <span className="badge-dot" />
              Cancelada
            </span>
          ) : found.status === 'completed' ? (
            <span className="badge badge-available">
              <span className="badge-dot" />
              Realizada
            </span>
          ) : (
            <span className="badge badge-available">
              <span className="badge-dot" />
              Agendada
            </span>
          )}
        </div>

        {found.status === 'cancelled' &&
          (trainerCancellation || oneOffReason) && (
            <div
              style={{
                marginTop: 'var(--space-md)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-xs)',
              }}
            >
              {trainerCancellation && (
                <p className="text-small text-muted">
                  Cancelada pelo trainer ·{' '}
                  {capitalize(
                    formatDate(trainerCancellation.timestamp, "d 'de' MMMM"),
                  )}{' '}
                  às {formatTime(trainerCancellation.timestamp)}
                </p>
              )}
              {oneOffReason && (
                <p
                  className="text-small"
                  style={{ color: 'var(--text-soft)' }}
                >
                  Motivo: {oneOffReason}
                </p>
              )}
            </div>
          )}
      </div>

      <div className="card" style={{ marginTop: 'var(--space-md)' }}>
        <p className="text-micro">Detalhes da sessão</p>
        <div
          style={{
            marginTop: 'var(--space-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-sm)',
          }}
        >
          <div style={detailRow}>
            <span style={detailLabel}>Data</span>
            <span style={detailValue}>
              {capitalize(formatDate(start, "EEEE',' dd 'de' MMMM"))}
            </span>
          </div>
          <div style={detailRow}>
            <span style={detailLabel}>Horário</span>
            <span style={detailValue}>{formatTime(start)}</span>
          </div>
          <div style={detailRow}>
            <span style={detailLabel}>Duração</span>
            <span style={detailValue}>{found.duration_minutes}min</span>
          </div>
          <div style={detailRow}>
            <span style={detailLabel}>Modalidade</span>
            <span style={detailValue}>{found.modality}</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 'var(--space-md)' }}>
        <p className="text-micro">
          Alunos inscritos · {found.enrolled.length}/{found.capacity}
        </p>

        {found.enrolled.length === 0 ? (
          <p
            className="text-small text-muted"
            style={{ marginTop: 'var(--space-md)' }}
          >
            Nenhum aluno inscrito.
          </p>
        ) : (
          <div style={{ marginTop: 'var(--space-md)' }}>
            {found.enrolled.map(e => (
              <div key={e.booking_id} className="session-detail-student">
                <span className="login-option-avatar" aria-hidden="true">
                  {getInitials(e.student_name)}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 500 }}>{e.student_name}</p>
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
        )}
      </div>
    </>
  );
}

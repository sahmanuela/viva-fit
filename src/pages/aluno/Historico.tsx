import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useStore } from '../../store';
import {
  deriveCreditEvents,
  getPastOrCancelledBookings,
} from '../../lib/student';
import { formatDate } from '../../lib/format';
import { BookingCard } from '../../components/BookingCard';
import { Tabs } from '../../components/Tabs';
import type { CreditEvent } from '../../lib/student';

type Tab = 'sessions' | 'credits';

const HISTORICO_TABS: { value: Tab; label: string }[] = [
  { value: 'sessions', label: 'Sessões' },
  { value: 'credits', label: 'Créditos' },
];

function CreditEventRow({ event }: { event: CreditEvent }) {
  const cls =
    event.delta === null
      ? 'credit-row-delta is-neutral'
      : event.delta > 0
        ? 'credit-row-delta is-positive'
        : event.delta < 0
          ? 'credit-row-delta is-negative'
          : 'credit-row-delta is-neutral';

  const label =
    event.delta === null
      ? '∞'
      : event.delta > 0
        ? `+${event.delta}`
        : event.delta === 0
          ? '—'
          : `${event.delta}`;

  return (
    <div className="credit-row">
      <p className="text-micro credit-row-date">
        {formatDate(event.timestamp, 'dd/MM')}
      </p>
      <p className={cls}>{label}</p>
      <div className="credit-row-body">
        <p className="text-small" style={{ color: 'var(--text)' }}>
          {event.label}
        </p>
        {event.detail && (
          <p
            className="text-small text-muted"
            style={{ marginTop: 2 }}
          >
            {event.detail}
          </p>
        )}
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      style={{
        marginTop: 'var(--space-lg)',
        padding: 'var(--space-2xl) var(--space-lg)',
        textAlign: 'center',
        background: 'var(--surface)',
        border: '1px dashed var(--border)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      <p
        className="heading-display"
        style={{ fontSize: 22, color: 'var(--text-soft)' }}
      >
        Sem registros ainda
      </p>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {message}
      </p>
    </div>
  );
}

export function AlunoHistorico() {
  const [tab, setTab] = useState<Tab>('sessions');
  const session = useStore(s => s.session);
  const student = useStore(s =>
    s.students.find(st => st.id === session.current_user_id),
  );
  const trainers = useStore(s => s.trainers);
  const bookings = useStore(s => s.bookings);

  if (!student) {
    return <Navigate to="/login" replace />;
  }

  const past = getPastOrCancelledBookings(bookings, student.id);
  const credits = deriveCreditEvents(student, bookings);

  return (
    <div className="screen">
      <p className="text-micro">Histórico</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Suas sessões</h1>

      <div style={{ marginTop: 'var(--space-lg)' }}>
        <Tabs
          value={tab}
          onChange={setTab}
          options={HISTORICO_TABS}
        />
      </div>

      {tab === 'sessions' ? (
        past.length === 0 ? (
          <EmptyState message="Quando você treinar, suas sessões aparecem aqui." />
        ) : (
          <div className="stack" style={{ marginTop: 'var(--space-lg)' }}>
            {past.map(b => (
              <BookingCard
                key={b.id}
                booking={b}
                trainer={trainers.find(t => t.id === b.trainer_id)}
                mode={b.status === 'cancelled' ? 'cancelled' : 'completed'}
              />
            ))}
          </div>
        )
      ) : credits.length === 0 ? (
        <EmptyState message="Movimentações de créditos aparecem aqui." />
      ) : (
        <div
          className="card"
          style={{ marginTop: 'var(--space-lg)', padding: '0 var(--space-lg)' }}
        >
          {credits.map(ev => (
            <CreditEventRow key={ev.id} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
}

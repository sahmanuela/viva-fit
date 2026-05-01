import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { parseISO } from 'date-fns';
import { Trash2 } from 'lucide-react';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { findCascadeCancellations } from '../../lib/availability';
import { capitalize, formatDate, formatTime } from '../../lib/format';
import { RecurringDayCard } from '../../components/RecurringDayCard';
import { OneOffBlockSheet } from '../../components/OneOffBlockSheet';
import { CascadeConfirmSheet } from '../../components/CascadeConfirmSheet';
import { ConfirmRemoveOneOffSheet } from '../../components/ConfirmRemoveOneOffSheet';
import type { Booking, OneOffBlock, TimeBlock, Weekday } from '../../types';

const WEEKDAY_ORDER: { day: Weekday; label: string }[] = [
  { day: 1, label: 'Segunda' },
  { day: 2, label: 'Terça' },
  { day: 3, label: 'Quarta' },
  { day: 4, label: 'Quinta' },
  { day: 5, label: 'Sexta' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
];

type CascadePending = {
  cancellations: Booking[];
  commit: () => void;
};

export function TrainerDisponibilidade() {
  const session = useStore(s => s.session);
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === session.current_user_id),
  );
  const studio = useStore(s => s.studio);
  const bookings = useStore(s => s.bookings);
  const students = useStore(s => s.students);
  const updateRecurring = useStore(s => s.updateTrainerRecurring);
  const addOneOff = useStore(s => s.addTrainerOneOffBlock);
  const removeOneOff = useStore(s => s.removeTrainerOneOffBlock);
  const pushToast = useToastStore(s => s.push);

  const [editingDay, setEditingDay] = useState<Weekday | null>(null);
  const [showOneOffSheet, setShowOneOffSheet] = useState(false);
  const [cascade, setCascade] = useState<CascadePending | null>(null);
  const [removingBlock, setRemovingBlock] = useState<OneOffBlock | null>(null);

  if (!trainer) return <Navigate to="/login" replace />;

  const now = new Date();
  const futureOneOffs = trainer.one_off_blocks
    .filter(b => parseISO(b.end).getTime() > now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start));

  function attemptSaveRecurring(weekday: Weekday, newBlocks: TimeBlock[]) {
    const newSchedule = {
      ...trainer!.recurring_availability,
      [weekday]: newBlocks,
    };
    const cancellations = findCascadeCancellations({
      trainer: trainer!,
      bookings,
      newRecurring: newSchedule,
      newOneOffBlocks: trainer!.one_off_blocks,
    });
    const commit = () => {
      const count = updateRecurring(trainer!.id, newSchedule);
      setEditingDay(null);
      setCascade(null);
      pushToast(
        'success',
        count > 0
          ? `Disponibilidade salva · ${count} ${
              count === 1 ? 'sessão cancelada' : 'sessões canceladas'
            }`
          : 'Disponibilidade salva',
      );
    };
    if (cancellations.length > 0) {
      setCascade({ cancellations, commit });
    } else {
      commit();
    }
  }

  function attemptAddOneOff(input: {
    start: string;
    end: string;
    reason?: string;
  }) {
    const probe: OneOffBlock = { ...input, id: '__probe__' };
    const newOneOffs = [...trainer!.one_off_blocks, probe];
    const cancellations = findCascadeCancellations({
      trainer: trainer!,
      bookings,
      newRecurring: trainer!.recurring_availability,
      newOneOffBlocks: newOneOffs,
    });
    const commit = () => {
      const count = addOneOff(trainer!.id, input);
      setShowOneOffSheet(false);
      setCascade(null);
      pushToast(
        'success',
        count > 0
          ? `Bloqueio criado · ${count} ${
              count === 1 ? 'sessão cancelada' : 'sessões canceladas'
            }`
          : 'Bloqueio criado',
      );
    };
    if (cancellations.length > 0) {
      setCascade({ cancellations, commit });
    } else {
      commit();
    }
  }

  function confirmRemoveOneOff() {
    if (!removingBlock) return;
    removeOneOff(trainer!.id, removingBlock.id);
    setRemovingBlock(null);
    pushToast('info', 'Bloqueio cancelado');
  }

  return (
    <div className="screen">
      <p className="text-micro">Disponibilidade</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Sua agenda</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Os horários definidos aqui aparecem na busca dos alunos. Mudanças
        afetam apenas bookings futuros.
      </p>

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Agenda semanal</h2>
      <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
        {WEEKDAY_ORDER.map(({ day, label }) => (
          <RecurringDayCard
            key={day}
            weekday={day}
            label={label}
            blocks={trainer.recurring_availability[day] ?? []}
            studioBlocks={studio.operating_hours[day] ?? []}
            isEditing={editingDay === day}
            onStartEdit={() => setEditingDay(day)}
            onCancel={() => setEditingDay(null)}
            onSave={blocks => attemptSaveRecurring(day, blocks)}
          />
        ))}
      </div>

      <div className="row-between" style={{ marginTop: 'var(--space-2xl)' }}>
        <h2 style={{ margin: 0 }}>Bloqueios pontuais</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowOneOffSheet(true)}
        >
          Novo
        </button>
      </div>

      {futureOneOffs.length === 0 ? (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-md)' }}
        >
          Nenhum bloqueio futuro. Crie um para férias, consultas ou imprevistos.
        </p>
      ) : (
        <div
          className="card"
          style={{
            marginTop: 'var(--space-md)',
            padding: '0 var(--space-lg)',
          }}
        >
          {futureOneOffs.map(b => (
            <OneOffItem
              key={b.id}
              block={b}
              onRemove={() => setRemovingBlock(b)}
            />
          ))}
        </div>
      )}

      {showOneOffSheet && (
        <OneOffBlockSheet
          onSubmit={attemptAddOneOff}
          onClose={() => setShowOneOffSheet(false)}
        />
      )}

      {cascade && (
        <CascadeConfirmSheet
          cancellations={cascade.cancellations}
          students={students}
          onConfirm={cascade.commit}
          onClose={() => setCascade(null)}
        />
      )}

      {removingBlock && (
        <ConfirmRemoveOneOffSheet
          block={removingBlock}
          onConfirm={confirmRemoveOneOff}
          onClose={() => setRemovingBlock(null)}
        />
      )}
    </div>
  );
}

function OneOffItem({
  block,
  onRemove,
}: {
  block: OneOffBlock;
  onRemove: () => void;
}) {
  const startISO = block.start;
  const endISO = block.end;
  const startDay = startISO.slice(0, 10);
  const endDay = endISO.slice(0, 10);
  const sameDay = startDay === endDay;

  return (
    <div className="one-off-item">
      <div style={{ flex: 1 }}>
        <p className="text-small" style={{ fontWeight: 500 }}>
          {sameDay
            ? `${capitalize(formatDate(startISO, "EEE',' d 'de' MMMM"))} · ${formatTime(startISO)}–${formatTime(endISO)}`
            : `${capitalize(formatDate(startISO, "d 'de' MMMM"))} ${formatTime(startISO)} → ${capitalize(formatDate(endISO, "d 'de' MMMM"))} ${formatTime(endISO)}`}
        </p>
        {block.reason && (
          <p
            className="text-small text-muted"
            style={{ marginTop: 2 }}
          >
            {block.reason}
          </p>
        )}
      </div>
      <button
        type="button"
        className="one-off-remove"
        onClick={onRemove}
        aria-label="Remover bloqueio"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

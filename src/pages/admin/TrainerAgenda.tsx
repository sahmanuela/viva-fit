import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { isSameMonth, startOfMonth } from 'date-fns';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../../store';
import {
  DiaView,
  MesView,
  SemanaView,
} from '../../components/TrainerAgendaViews';
import { Tabs } from '../../components/Tabs';

type View = 'dia' | 'semana' | 'mês';

const PERIOD_OPTIONS: { value: View; label: string }[] = [
  { value: 'dia', label: 'dia' },
  { value: 'semana', label: 'semana' },
  { value: 'mês', label: 'mês' },
];

export function AdminTrainerAgenda() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const trainer = useStore(s => s.trainers.find(t => t.id === id));
  const bookings = useStore(s => s.bookings);
  const students = useStore(s => s.students);

  const [view, setView] = useState<View>('dia');
  const [daySelected, setDaySelected] = useState(() => new Date());
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(new Date()));
  const [monthSelected, setMonthSelected] = useState(() => {
    const today = new Date();
    return isSameMonth(today, startOfMonth(today)) ? today : startOfMonth(today);
  });

  if (!trainer) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>

      <p className="text-micro">Agenda · admin (somente leitura)</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>{trainer.name}</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {trainer.modality} · capacidade {trainer.capacity}
      </p>

      <div style={{ marginTop: 'var(--space-lg)' }}>
        <Tabs
          ariaLabel="Período"
          value={view}
          onChange={setView}
          options={PERIOD_OPTIONS}
        />
      </div>

      {view === 'dia' && (
        <DiaView
          trainer={trainer}
          bookings={bookings}
          students={students}
          daySelected={daySelected}
          onSelectDay={setDaySelected}
        />
      )}

      {view === 'semana' && (
        <SemanaView
          trainer={trainer}
          bookings={bookings}
          students={students}
        />
      )}

      {view === 'mês' && (
        <MesView
          trainer={trainer}
          bookings={bookings}
          students={students}
          viewMonth={viewMonth}
          selectedDay={monthSelected}
          onChangeMonth={next => {
            setViewMonth(next);
            const today = new Date();
            setMonthSelected(
              isSameMonth(today, next) ? today : startOfMonth(next),
            );
          }}
          onSelectDay={setMonthSelected}
        />
      )}
    </div>
  );
}

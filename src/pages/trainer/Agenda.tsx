import { useState } from 'react';
import {
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Navigate } from 'react-router-dom';
import { useStore } from '../../store';
import { capitalize } from '../../lib/format';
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

export function TrainerAgenda() {
  const session = useStore(s => s.session);
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === session.current_user_id),
  );
  const bookings = useStore(s => s.bookings);
  const students = useStore(s => s.students);

  const [view, setView] = useState<View>('dia');
  const [daySelected, setDaySelected] = useState(() => new Date());
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(new Date()));
  const [monthSelected, setMonthSelected] = useState(() => {
    const today = new Date();
    return isSameMonth(today, startOfMonth(today)) ? today : startOfMonth(today);
  });

  if (!trainer) return <Navigate to="/login" replace />;

  return (
    <div className="screen">
      <p className="text-micro">Agenda</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>
        {view === 'dia'
          ? isSameDay(daySelected, new Date())
            ? 'Hoje'
            : capitalize(format(daySelected, "EEEE '·' d 'de' MMMM", { locale: ptBR }))
          : view === 'semana'
            ? 'Próximos 7 dias'
            : capitalize(format(viewMonth, "MMMM 'de' yyyy", { locale: ptBR }))}
      </h1>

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
            setMonthSelected(isSameMonth(today, next) ? today : startOfMonth(next));
          }}
          onSelectDay={setMonthSelected}
        />
      )}
    </div>
  );
}

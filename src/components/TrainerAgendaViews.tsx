import { useEffect, useMemo, useRef } from 'react';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  format,
  formatISO,
  getDate,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { capitalize, formatDayMonth, formatWeekdayShort } from '../lib/format';
import {
  countSessionsByDay,
  getTrainerSessions,
  monthCalendarBounds,
  nextSevenDaysBounds,
  sessionsForDay,
  type TrainerSession,
} from '../lib/trainer';
import { TrainerSessionCard } from './TrainerSessionCard';
import type { Booking, Student, Trainer } from '../types';

const WEEKDAY_HEADERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DIA_HORIZON_DAYS = 30;

function groupByDay(sessions: TrainerSession[]): Map<string, TrainerSession[]> {
  const map = new Map<string, TrainerSession[]>();
  for (const s of sessions) {
    const key = startOfDay(parseISO(s.start)).toISOString();
    const arr = map.get(key) ?? [];
    arr.push(s);
    map.set(key, arr);
  }
  return map;
}

// -------------------- DIA --------------------

type DiaProps = {
  trainer: Trainer;
  bookings: Booking[];
  students: Student[];
  daySelected: Date;
  onSelectDay: (day: Date) => void;
};

export function DiaView({
  trainer,
  bookings,
  students,
  daySelected,
  onSelectDay,
}: DiaProps) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const dayRange = useMemo(() => {
    return eachDayOfInterval({
      start: today,
      end: addDays(today, DIA_HORIZON_DAYS),
    });
  }, [today]);

  useEffect(() => {
    if (isBefore(startOfDay(daySelected), today)) {
      onSelectDay(today);
    }
  }, [daySelected, today, onSelectDay]);

  const exclusiveEnd = useMemo(
    () => addDays(dayRange[dayRange.length - 1], 1),
    [dayRange],
  );

  const rangeSessions = useMemo(
    () =>
      getTrainerSessions({
        trainer,
        bookings,
        students,
        from: today,
        to: exclusiveEnd,
      }),
    [trainer, bookings, students, today, exclusiveEnd],
  );

  const counts = useMemo(() => countSessionsByDay(rangeSessions), [rangeSessions]);
  const daySessions = useMemo(
    () => sessionsForDay(rangeSessions, daySelected),
    [rangeSessions, daySelected],
  );

  const heading = isSameDay(daySelected, today)
    ? 'Hoje'
    : capitalize(format(daySelected, "EEEE '·' d 'de' MMMM", { locale: ptBR }));

  const monthLabel = capitalize(
    format(daySelected, 'MMMM yyyy', { locale: ptBR }),
  );
  const firstDay = dayRange[0];
  const lastDay = dayRange[dayRange.length - 1];
  const atFirstMonth = isSameMonth(daySelected, firstDay);
  const atLastMonth = isSameMonth(daySelected, lastDay);

  function shiftMonth(dir: 1 | -1) {
    const target = startOfMonth(addMonths(daySelected, dir));
    let candidate = target;
    if (isBefore(candidate, startOfMonth(firstDay))) candidate = firstDay;
    if (isAfter(candidate, lastDay)) candidate = lastDay;
    const found =
      dayRange.find(d => isSameMonth(d, candidate) && !isBefore(d, candidate)) ??
      dayRange.find(d => isSameMonth(d, candidate)) ??
      (dir === 1 ? lastDay : firstDay);
    onSelectDay(found);
  }

  const stripRef = useRef<HTMLDivElement | null>(null);
  const selectedDayKey = formatISO(daySelected, { representation: 'date' });
  useEffect(() => {
    const el = stripRef.current?.querySelector(
      `[data-day="${selectedDayKey}"]`,
    ) as HTMLElement | null;
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [selectedDayKey]);

  return (
    <>
      <div
        className="month-strip-header"
        style={{ marginTop: 'var(--space-md)' }}
      >
        {!atFirstMonth ? (
          <button
            type="button"
            className="month-strip-arrow"
            onClick={() => shiftMonth(-1)}
            aria-label="Mês anterior"
          >
            <ChevronLeft size={20} />
          </button>
        ) : (
          <span className="month-strip-arrow-spacer" aria-hidden />
        )}
        <span className="month-strip-title">{monthLabel}</span>
        {!atLastMonth ? (
          <button
            type="button"
            className="month-strip-arrow"
            onClick={() => shiftMonth(1)}
            aria-label="Próximo mês"
          >
            <ChevronRight size={20} />
          </button>
        ) : (
          <span className="month-strip-arrow-spacer" aria-hidden />
        )}
      </div>
      <div
        className="month-day-strip"
        role="grid"
        aria-label="Dias disponíveis"
        ref={stripRef}
      >
        {dayRange.map(day => {
          const isToday = isSameDay(day, today);
          const isSelected = isSameDay(day, daySelected);
          const dayKey = formatISO(day, { representation: 'date' });
          const count = counts.get(dayKey) ?? 0;
          const cls = [
            'day-strip-cell',
            'month-day-cell',
            isToday && 'is-today',
            isSelected && 'is-selected',
          ]
            .filter(Boolean)
            .join(' ');
          const weekdayShort = format(day, 'EEE', { locale: ptBR })
            .replace('.', '')
            .slice(0, 3)
            .toUpperCase();
          return (
            <button
              key={dayKey}
              type="button"
              className={cls}
              data-day={dayKey}
              onClick={() => onSelectDay(day)}
              role="gridcell"
              aria-selected={isSelected}
              aria-label={`${weekdayShort} ${getDate(day)} — ${count} ${
                count === 1 ? 'sessão' : 'sessões'
              }`}
            >
              <span className="day-strip-cell-weekday">{weekdayShort}</span>
              <span className="day-strip-cell-num">{getDate(day)}</span>
              <span className="day-strip-cell-count">
                {count > 0 ? `${count} ${count === 1 ? 'aula' : 'aulas'}` : '—'}
              </span>
            </button>
          );
        })}
      </div>

      <h2 style={{ marginTop: 'var(--space-2xl)', fontSize: 16 }}>{heading}</h2>

      {daySessions.length === 0 ? (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-md)' }}
        >
          Nenhuma sessão neste dia.
        </p>
      ) : (
        <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
          {daySessions.map(s => (
            <TrainerSessionCard key={s.start} session={s} />
          ))}
        </div>
      )}
    </>
  );
}

// -------------------- SEMANA --------------------

type SemanaProps = {
  trainer: Trainer;
  bookings: Booking[];
  students: Student[];
};

export function SemanaView({ trainer, bookings, students }: SemanaProps) {
  const [from, to] = nextSevenDaysBounds();
  const sessions = getTrainerSessions({ trainer, bookings, students, from, to });
  const grouped = groupByDay(sessions);

  return (
    <>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-lg)' }}
      >
        {sessions.length === 0
          ? 'Sem sessões marcadas nos próximos 7 dias.'
          : `${sessions.length} ${
              sessions.length === 1 ? 'sessão agendada' : 'sessões agendadas'
            }`}
      </p>

      {sessions.length === 0 ? (
        <div
          style={{
            marginTop: 'var(--space-2xl)',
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
            Semana livre
          </p>
        </div>
      ) : (
        Array.from(grouped.entries()).map(([dayIso, daySessions]) => {
          const date = parseISO(dayIso);
          const today = isSameDay(date, new Date());
          return (
            <section key={dayIso}>
              <h2 className="slot-day-heading" style={{ fontSize: 16 }}>
                {today
                  ? `Hoje · ${formatDayMonth(dayIso)}`
                  : `${capitalize(formatWeekdayShort(dayIso))} · ${formatDayMonth(dayIso)}`}
              </h2>
              <div className="stack" style={{ marginTop: 'var(--space-sm)' }}>
                {daySessions.map(s => (
                  <TrainerSessionCard key={s.start} session={s} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </>
  );
}

// -------------------- MÊS --------------------

type MesProps = {
  trainer: Trainer;
  bookings: Booking[];
  students: Student[];
  viewMonth: Date;
  selectedDay: Date;
  onChangeMonth: (next: Date) => void;
  onSelectDay: (day: Date) => void;
};

export function MesView({
  trainer,
  bookings,
  students,
  viewMonth,
  selectedDay,
  onChangeMonth,
  onSelectDay,
}: MesProps) {
  const calBounds = useMemo(() => monthCalendarBounds(viewMonth), [viewMonth]);

  const sessions = useMemo(
    () =>
      getTrainerSessions({
        trainer,
        bookings,
        students,
        from: calBounds[0],
        to: calBounds[1],
      }),
    [trainer, bookings, students, calBounds],
  );

  const counts = useMemo(() => countSessionsByDay(sessions), [sessions]);
  const daysOfDay = useMemo(() => {
    const lastInclusive = new Date(calBounds[1]);
    lastInclusive.setDate(lastInclusive.getDate() - 1);
    return eachDayOfInterval({ start: calBounds[0], end: lastInclusive });
  }, [calBounds]);

  const selectedSessions = useMemo(
    () => sessionsForDay(sessions, selectedDay),
    [sessions, selectedDay],
  );

  const monthLabel = capitalize(
    format(viewMonth, "MMMM 'de' yyyy", { locale: ptBR }),
  );

  return (
    <>
      <div className="month-nav">
        <button
          type="button"
          className="month-nav-button"
          onClick={() => onChangeMonth(addMonths(viewMonth, -1))}
          aria-label="Mês anterior"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="month-nav-label">{monthLabel}</span>
        <button
          type="button"
          className="month-nav-button"
          onClick={() => onChangeMonth(addMonths(viewMonth, 1))}
          aria-label="Próximo mês"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="month-grid" role="grid" aria-label="Calendário">
        {WEEKDAY_HEADERS.map(d => (
          <div key={d} className="month-day-header">
            {d}
          </div>
        ))}
        {daysOfDay.map(day => {
          const inMonth = isSameMonth(day, viewMonth);
          const isToday = isSameDay(day, new Date());
          const isSelected = isSameDay(day, selectedDay);
          const dayKey = formatISO(day, { representation: 'date' });
          const count = counts.get(dayKey) ?? 0;
          const cls = [
            'month-day',
            !inMonth && 'is-out',
            isToday && 'is-today',
            isSelected && 'is-selected',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={dayKey}
              type="button"
              className={cls}
              onClick={() => onSelectDay(day)}
              aria-pressed={isSelected}
              aria-label={`${getDate(day)} — ${count} ${
                count === 1 ? 'sessão' : 'sessões'
              }`}
            >
              <span className="month-day-num">{getDate(day)}</span>
              {count > 0 && <span className="month-day-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <h2 style={{ marginTop: 'var(--space-2xl)', fontSize: 16 }}>
        {capitalize(format(selectedDay, "EEEE '·' d 'de' MMMM", { locale: ptBR }))}
      </h2>
      {selectedSessions.length === 0 ? (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-md)' }}
        >
          Nenhuma sessão neste dia.
        </p>
      ) : (
        <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
          {selectedSessions.map(s => (
            <TrainerSessionCard key={s.start} session={s} />
          ))}
        </div>
      )}
    </>
  );
}

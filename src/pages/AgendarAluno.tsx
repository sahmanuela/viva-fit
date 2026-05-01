import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  addDays,
  addMonths,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { capitalize, formatTime, weekdayAbbr } from '../lib/format';
import { getCurrentCycle, isUnlimitedCycle } from '../lib/student';
import {
  getEffectiveCreditsRemaining,
  hasMonthlyReset,
} from '../lib/cycles';
import { generateSlots, type Slot } from '../lib/slots';
import { Avatar } from '../components/Avatar';
import type { Booking, Student, StudioConfig, Trainer } from '../types';

export function AgendarAluno() {
  const navigate = useNavigate();
  const session = useStore(s => s.session);
  const trainers = useStore(s => s.trainers);
  const students = useStore(s => s.students);
  const bookings = useStore(s => s.bookings);
  const studio = useStore(s => s.studio);

  const role = session.current_role;
  const confirmPath =
    role === 'admin'
      ? '/admin/agendar-aluno/confirmar'
      : '/trainer/agendar-aluno/confirmar';
  const lockedTrainerId =
    role === 'trainer' ? session.current_user_id : null;
  const lockedTrainer = lockedTrainerId
    ? trainers.find(t => t.id === lockedTrainerId)
    : undefined;

  if (role === 'trainer' && !lockedTrainer) {
    return <Navigate to="/login" replace />;
  }

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);

  const bookableStudents = useMemo(
    () => students.filter(s => s.status === 'active'),
    [students],
  );

  const selectedStudent = selectedStudentId
    ? (students.find(s => s.id === selectedStudentId) ?? null)
    : null;

  return (
    <div className="screen booking-screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>
      <p className="text-micro">Agendar</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Agendar para aluno</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {role === 'trainer' && lockedTrainer
          ? `Reserve um horário com você em nome de um aluno ativo.`
          : 'Reserve um horário em nome de um aluno ativo do estúdio.'}
      </p>

      <p className="booking-section-label">para quem?</p>
      <button
        type="button"
        className="admin-link-card"
        onClick={() => setPickerOpen(true)}
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {selectedStudent ? (
          <>
            <Avatar name={selectedStudent.name} size={40} fontSize={14} />
            <span className="admin-link-card-text">
              <span className="admin-link-card-title">
                {selectedStudent.name}
              </span>
              <span className="admin-link-card-desc">
                Toque para trocar de aluno
              </span>
            </span>
            <ChevronRight size={18} aria-hidden="true" color="var(--muted)" />
          </>
        ) : (
          <>
            <span className="admin-link-card-icon" aria-hidden="true">
              <Search size={18} />
            </span>
            <span className="admin-link-card-text">
              <span className="admin-link-card-title">Selecionar aluno</span>
              <span className="admin-link-card-desc">
                {bookableStudents.length}{' '}
                {bookableStudents.length === 1
                  ? 'aluno ativo no estúdio'
                  : 'alunos ativos no estúdio'}
              </span>
            </span>
            <ChevronRight size={18} aria-hidden="true" color="var(--muted)" />
          </>
        )}
      </button>

      {selectedStudent && (
        <SlotPicker
          student={selectedStudent}
          trainers={trainers}
          bookings={bookings}
          studio={studio}
          lockedTrainerId={lockedTrainerId}
          onConfirm={(trainer_id, start) => {
            const params = new URLSearchParams({
              student: selectedStudent.id,
              trainer: trainer_id,
              start,
            });
            navigate(`${confirmPath}?${params.toString()}`);
          }}
        />
      )}

      {pickerOpen && (
        <StudentPickerSheet
          students={bookableStudents}
          selectedId={selectedStudentId}
          onPick={id => {
            setSelectedStudentId(id);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

type SlotPickerProps = {
  student: Student;
  trainers: Trainer[];
  bookings: Booking[];
  studio: StudioConfig;
  lockedTrainerId: string | null;
  onConfirm: (trainer_id: string, start: string) => void;
};

function SlotPicker({
  student,
  trainers,
  bookings,
  studio,
  lockedTrainerId,
  onConfirm,
}: SlotPickerProps) {
  const cycle = getCurrentCycle(student);

  if (!cycle) {
    return (
      <div className="card stack-sm" style={{ marginTop: 'var(--space-xl)' }}>
        <p className="text-micro">Sem plano ativo</p>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
          Não é possível agendar
        </p>
        <p className="text-small" style={{ color: 'var(--text-soft)' }}>
          Esse aluno não tem um ciclo de plano ativo. Atribua ou renove um plano
          antes de agendar.
        </p>
      </div>
    );
  }

  const unlimited = isUnlimitedCycle(cycle);
  const monthly = hasMonthlyReset(cycle);
  const effectiveCredits = getEffectiveCreditsRemaining(cycle);

  if (effectiveCredits !== null && effectiveCredits <= 0) {
    return (
      <div className="card stack-sm" style={{ marginTop: 'var(--space-xl)' }}>
        <p className="text-micro">
          {monthly ? 'Sem créditos este mês' : 'Sem créditos restantes'}
        </p>
        <p
          className="heading-display"
          style={{ color: 'var(--state-cancelled)' }}
        >
          0
        </p>
        <p className="text-small" style={{ color: 'var(--text-soft)' }}>
          {monthly
            ? 'Os créditos deste mês já foram usados. No início do próximo mês eles voltam automaticamente, ou você pode ajustar manualmente pelo cadastro do aluno.'
            : 'O ciclo do aluno está sem créditos. Ajuste manualmente pelo cadastro ou aguarde a renovação.'}
        </p>
      </div>
    );
  }

  return (
    <BookingPicker
      student={student}
      trainers={trainers}
      bookings={bookings}
      studio={studio}
      cycleEndIso={cycle.end_date}
      unlimited={unlimited}
      monthly={monthly}
      effectiveCredits={effectiveCredits}
      lockedTrainerId={lockedTrainerId}
      onConfirm={onConfirm}
    />
  );
}

type BookingPickerProps = {
  student: Student;
  trainers: Trainer[];
  bookings: Booking[];
  studio: StudioConfig;
  cycleEndIso: string;
  unlimited: boolean;
  monthly: boolean;
  effectiveCredits: number | null;
  lockedTrainerId: string | null;
  onConfirm: (trainer_id: string, start: string) => void;
};

function BookingPicker({
  student,
  trainers,
  bookings,
  studio,
  cycleEndIso,
  unlimited,
  monthly,
  effectiveCredits,
  lockedTrainerId,
  onConfirm,
}: BookingPickerProps) {
  const dayRange = useMemo(() => {
    const days: Date[] = [];
    const today = startOfDay(new Date());
    const end = parseISO(cycleEndIso);
    let d = today;
    while (!isAfter(d, end)) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [cycleEndIso]);

  const slots = useMemo(
    () =>
      generateSlots({
        trainers,
        bookings,
        studio,
        student,
        daysAhead: Math.max(1, dayRange.length),
        onlyTrainerId: lockedTrainerId ?? undefined,
      }),
    [trainers, bookings, studio, student, dayRange.length, lockedTrainerId],
  );

  const countByDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of slots) {
      const k = startOfDay(parseISO(s.start)).toISOString();
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [slots]);

  const initialDayIso = (dayRange[0] ?? startOfDay(new Date())).toISOString();
  const [selectedDayIso, setSelectedDayIso] = useState(initialDayIso);
  const selectedDay = useMemo(
    () => parseISO(selectedDayIso),
    [selectedDayIso],
  );

  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(
    lockedTrainerId,
  );
  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);

  useEffect(() => {
    if (lockedTrainerId) setSelectedTrainerId(lockedTrainerId);
  }, [lockedTrainerId]);

  const visibleSlots = useMemo(
    () =>
      slots.filter(s => {
        if (!isSameDay(parseISO(s.start), selectedDay)) return false;
        if (selectedTrainerId && s.trainer_id !== selectedTrainerId)
          return false;
        return true;
      }),
    [slots, selectedDay, selectedTrainerId],
  );

  useEffect(() => {
    setSelectedSlotKey(null);
  }, [selectedDayIso, selectedTrainerId]);

  const stripRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = stripRef.current?.querySelector(
      `[data-day="${selectedDayIso}"]`,
    ) as HTMLElement | null;
    el?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [selectedDayIso]);

  function shiftMonth(dir: 1 | -1) {
    if (dayRange.length === 0) return;
    const target = startOfMonth(addMonths(selectedDay, dir));
    const first = dayRange[0];
    const last = dayRange[dayRange.length - 1];
    let candidate = target;
    if (isBefore(candidate, startOfMonth(first))) candidate = first;
    if (isAfter(candidate, last)) candidate = last;
    const found =
      dayRange.find(
        d => isSameMonth(d, candidate) && !isBefore(d, candidate),
      ) ??
      dayRange.find(d => isSameMonth(d, candidate)) ??
      (dir === 1 ? last : first);
    setSelectedDayIso(found.toISOString());
  }

  const selectedSlot = useMemo(
    () =>
      slots.find(s => `${s.trainer_id}_${s.start}` === selectedSlotKey) ??
      null,
    [slots, selectedSlotKey],
  );

  const monthLabel = capitalize(
    format(selectedDay, 'MMMM yyyy', { locale: ptBR }),
  );
  const atFirstMonth =
    dayRange.length === 0 || isSameMonth(selectedDay, dayRange[0]);
  const atLastMonth =
    dayRange.length === 0 ||
    isSameMonth(selectedDay, dayRange[dayRange.length - 1]);

  return (
    <>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-md)' }}
      >
        {unlimited
          ? 'Plano ilimitado · nenhum crédito é debitado'
          : monthly
            ? `${effectiveCredits} créditos disponíveis este mês`
            : `${effectiveCredits} créditos disponíveis no ciclo`}
      </p>

      <p className="booking-section-label">quando?</p>
      <div className="month-strip-header">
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
          const dayIso = day.toISOString();
          const isToday = isSameDay(day, new Date());
          const isSelected = isSameDay(day, selectedDay);
          const count = countByDay.get(dayIso) ?? 0;
          const cls = [
            'day-strip-cell',
            'month-day-cell',
            isToday && 'is-today',
            isSelected && 'is-selected',
          ]
            .filter(Boolean)
            .join(' ');
          const weekdayShort = weekdayAbbr(day);
          return (
            <button
              key={dayIso}
              type="button"
              className={cls}
              data-day={dayIso}
              onClick={() => setSelectedDayIso(dayIso)}
              role="gridcell"
              aria-selected={isSelected}
            >
              <span className="day-strip-cell-weekday">{weekdayShort}</span>
              <span className="day-strip-cell-num">{format(day, 'd')}</span>
              <span className="day-strip-cell-count">
                {count > 0
                  ? `${count} ${count === 1 ? 'aula' : 'aulas'}`
                  : '—'}
              </span>
            </button>
          );
        })}
      </div>

      {!lockedTrainerId && (
        <>
          <p className="booking-section-label">com quem?</p>
          <div className="booking-trainers">
            <button
              type="button"
              className={`chip${selectedTrainerId === null ? ' is-active' : ''}`}
              onClick={() => setSelectedTrainerId(null)}
            >
              qualquer
            </button>
            {trainers
              .filter(t => t.active)
              .map(t => (
                <button
                  key={t.id}
                  type="button"
                  className={`chip${selectedTrainerId === t.id ? ' is-active' : ''}`}
                  onClick={() => setSelectedTrainerId(t.id)}
                >
                  {t.name.split(' ')[0].toLowerCase()}
                </button>
              ))}
          </div>
        </>
      )}

      <p className="booking-section-label">horários disponíveis</p>
      {visibleSlots.length === 0 ? (
        <div className="booking-empty">
          <p className="text-small text-muted">
            Nenhum horário disponível neste dia.
            {lockedTrainerId
              ? ' Tente outro dia.'
              : ' Tente outro dia ou trainer.'}
          </p>
        </div>
      ) : (
        <div className="slot-grid">
          {visibleSlots.map((s: Slot) => {
            const key = `${s.trainer_id}_${s.start}`;
            const sel = selectedSlotKey === key;
            return (
              <button
                key={key}
                type="button"
                className={`slot-grid-card${sel ? ' is-selected' : ''}`}
                onClick={() => setSelectedSlotKey(key)}
              >
                <span className="slot-grid-card-time">
                  {formatTime(s.start)}
                </span>
                {!lockedTrainerId && selectedTrainerId === null && (
                  <span className="slot-grid-card-trainer">
                    {s.trainer_name.split(' ')[0].toLowerCase()}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="booking-cta">
        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={() => {
            if (selectedSlot) {
              onConfirm(selectedSlot.trainer_id, selectedSlot.start);
            }
          }}
          disabled={!selectedSlot}
        >
          Confirmar
        </button>
      </div>
    </>
  );
}

type StudentPickerSheetProps = {
  students: Student[];
  selectedId: string | null;
  onPick: (id: string) => void;
  onClose: () => void;
};

function StudentPickerSheet({
  students,
  selectedId,
  onPick,
  onClose,
}: StudentPickerSheetProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...students].sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR'),
    );
    if (!q) return sorted;
    return sorted.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q),
    );
  }, [students, query]);

  return (
    <>
      <div
        className="sheet-overlay"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="agendar-aluno-picker-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-md)',
          }}
        >
          <h2
            id="agendar-aluno-picker-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-h2)',
              fontWeight: 500,
            }}
          >
            Selecionar aluno
          </h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Fechar"
            style={{
              background: 'transparent',
              border: 'none',
              padding: 'var(--space-xs)',
              cursor: 'pointer',
              color: 'var(--muted)',
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          className="row"
          style={{
            marginTop: 'var(--space-md)',
            gap: 'var(--space-sm)',
            position: 'relative',
          }}
        >
          <Search
            size={16}
            color="var(--muted)"
            style={{
              position: 'absolute',
              left: 'var(--space-md)',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            className="input"
            type="search"
            placeholder="Buscar por nome, e-mail ou telefone"
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{ paddingLeft: 36 }}
            autoFocus
          />
        </div>

        {filtered.length === 0 ? (
          <p
            className="text-small text-muted"
            style={{
              marginTop: 'var(--space-xl)',
              textAlign: 'center',
            }}
          >
            Nenhum aluno encontrado.
          </p>
        ) : (
          <div
            className="stack"
            style={{ marginTop: 'var(--space-md)', paddingBottom: 'var(--space-md)' }}
          >
            {filtered.map(s => {
              const isSelected = s.id === selectedId;
              return (
                <button
                  key={s.id}
                  type="button"
                  className="admin-link-card"
                  onClick={() => onPick(s.id)}
                  style={
                    isSelected
                      ? {
                          borderColor: 'var(--primary-500)',
                          background: 'var(--primary-50)',
                        }
                      : undefined
                  }
                >
                  <Avatar name={s.name} size={40} fontSize={14} />
                  <span className="admin-link-card-text">
                    <span className="admin-link-card-title">{s.name}</span>
                    <span className="admin-link-card-desc">{s.email}</span>
                  </span>
                  <ChevronRight
                    size={18}
                    aria-hidden="true"
                    color="var(--muted)"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}


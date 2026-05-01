import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Navigate,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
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
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../../store';
import {
  capitalize,
  formatDate,
  formatTime,
  weekdayAbbr,
} from '../../lib/format';
import {
  daysUntilCycleEnd,
  getCurrentCycle,
  isUnlimitedCycle,
} from '../../lib/student';
import {
  getEffectiveCreditsRemaining,
  hasMonthlyReset,
} from '../../lib/cycles';
import { generateSlots, type Slot } from '../../lib/slots';
import { ContactStudio } from '../../components/ContactStudio';
import type { Booking, Student, StudioConfig, Trainer } from '../../types';

function NoCreditsCard({ monthly }: { monthly: boolean }) {
  return (
    <div className="card stack-sm" style={{ marginTop: 'var(--space-xl)' }}>
      <p className="text-micro">
        {monthly ? 'Créditos deste mês' : 'Créditos restantes'}
      </p>
      <p
        className="heading-display"
        style={{ color: 'var(--state-cancelled)' }}
      >
        0
      </p>
      <p className="text-small text-muted">
        {monthly
          ? 'Você usou todos os créditos deste mês. No início do próximo mês os créditos voltam automaticamente.'
          : 'Você usou todos os créditos do seu ciclo. Para agendar mais sessões, fale com a studio.'}
      </p>
      {!monthly && <ContactStudio />}
    </div>
  );
}

function NotActiveCard({
  reason,
}: {
  reason: 'pending_payment' | 'expired' | 'inactive' | 'no_cycle';
}) {
  const message = {
    pending_payment:
      'Seu plano está aguardando confirmação de pagamento. Você poderá agendar assim que a studio confirmar.',
    expired:
      'Seu plano expirou. Renove para voltar a agendar sessões.',
    inactive:
      'Sua conta está desativada. Para reativar, fale com a studio.',
    no_cycle:
      'Você não tem um plano ativo. Fale com a studio para começar.',
  }[reason];

  return (
    <div className="card stack-sm" style={{ marginTop: 'var(--space-xl)' }}>
      <p className="text-micro">Agendar indisponível</p>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
        Plano não ativo
      </p>
      <p className="text-small" style={{ color: 'var(--text-soft)' }}>
        {message}
      </p>
      <ContactStudio variant="primary" />
    </div>
  );
}

export function AlunoAgendar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rescheduleId = searchParams.get('reschedule') ?? undefined;

  const session = useStore(s => s.session);
  const student = useStore(s =>
    s.students.find(st => st.id === session.current_user_id),
  );
  const trainers = useStore(s => s.trainers);
  const bookings = useStore(s => s.bookings);
  const studio = useStore(s => s.studio);

  const oldBooking = useMemo(
    () => (rescheduleId ? bookings.find(b => b.id === rescheduleId) : undefined),
    [bookings, rescheduleId],
  );
  const oldTrainer = oldBooking
    ? trainers.find(t => t.id === oldBooking.trainer_id)
    : undefined;

  if (!student) return <Navigate to="/login" replace />;

  if (student.status === 'pending_payment')
    return <UnavailableScreen reason="pending_payment" />;
  if (student.status === 'expired')
    return <UnavailableScreen reason="expired" />;
  if (student.status === 'inactive')
    return <UnavailableScreen reason="inactive" />;

  const cycle = getCurrentCycle(student);
  if (!cycle) return <UnavailableScreen reason="no_cycle" />;

  const effectiveCredits = getEffectiveCreditsRemaining(cycle);
  const monthly = hasMonthlyReset(cycle);
  if (effectiveCredits !== null && effectiveCredits <= 0) {
    return (
      <div className="screen">
        <p className="text-micro">Agendar</p>
        <h1 style={{ marginTop: 'var(--space-xs)' }}>Próximos horários</h1>
        <NoCreditsCard monthly={monthly} />
      </div>
    );
  }

  return (
    <BookingScreen
      navigate={navigate}
      student={student}
      trainers={trainers}
      bookings={bookings}
      studio={studio}
      cycleEndIso={cycle.end_date}
      unlimited={isUnlimitedCycle(cycle)}
      monthly={monthly}
      effectiveCredits={effectiveCredits}
      daysUntilEnd={daysUntilCycleEnd(cycle)}
      rescheduleId={rescheduleId}
      oldBooking={oldBooking}
      oldTrainerName={oldTrainer?.name}
    />
  );
}

function UnavailableScreen({
  reason,
}: {
  reason: 'pending_payment' | 'expired' | 'inactive' | 'no_cycle';
}) {
  return (
    <div className="screen">
      <p className="text-micro">Agendar</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Próximos horários</h1>
      <NotActiveCard reason={reason} />
    </div>
  );
}

type BookingScreenProps = {
  navigate: ReturnType<typeof useNavigate>;
  student: Student;
  trainers: Trainer[];
  bookings: Booking[];
  studio: StudioConfig;
  cycleEndIso: string;
  unlimited: boolean;
  monthly: boolean;
  effectiveCredits: number | null;
  daysUntilEnd: number;
  rescheduleId?: string;
  oldBooking?: Booking;
  oldTrainerName?: string;
};

function BookingScreen({
  navigate,
  student,
  trainers,
  bookings,
  studio,
  cycleEndIso,
  unlimited,
  monthly,
  effectiveCredits,
  daysUntilEnd,
  rescheduleId,
  oldBooking,
  oldTrainerName,
}: BookingScreenProps) {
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
        excludeBookingId: rescheduleId,
      }),
    [trainers, bookings, studio, student, dayRange.length, rescheduleId],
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
  const selectedDay = useMemo(() => parseISO(selectedDayIso), [selectedDayIso]);

  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(null);
  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);

  const visibleSlots = useMemo(
    () =>
      slots.filter(s => {
        if (!isSameDay(parseISO(s.start), selectedDay)) return false;
        if (selectedTrainerId && s.trainer_id !== selectedTrainerId) return false;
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
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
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
      dayRange.find(d => isSameMonth(d, candidate) && !isBefore(d, candidate)) ??
      dayRange.find(d => isSameMonth(d, candidate)) ??
      (dir === 1 ? last : first);
    setSelectedDayIso(found.toISOString());
  }

  function pickSlot() {
    if (!selectedSlotKey) return;
    const slot = slots.find(
      s => `${s.trainer_id}_${s.start}` === selectedSlotKey,
    );
    if (!slot) return;
    const params = new URLSearchParams();
    params.set('trainer', slot.trainer_id);
    params.set('start', slot.start);
    if (rescheduleId) params.set('reschedule', rescheduleId);
    navigate(`/aluno/agendar/confirmar?${params.toString()}`);
  }

  const monthLabel = capitalize(
    format(selectedDay, 'MMMM yyyy', { locale: ptBR }),
  );
  const atFirstMonth =
    dayRange.length === 0 || isSameMonth(selectedDay, dayRange[0]);
  const atLastMonth =
    dayRange.length === 0 ||
    isSameMonth(selectedDay, dayRange[dayRange.length - 1]);

  return (
    <div className="screen booking-screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>
      {oldBooking && (
        <div className="reschedule-banner">
          <p className="text-micro" style={{ color: 'var(--accent-600)' }}>
            Remarcando sessão
          </p>
          <p style={{ marginTop: 'var(--space-xs)', fontWeight: 500 }}>
            {capitalize(formatDate(oldBooking.start, "EEEE',' d 'de' MMMM"))} ·{' '}
            {formatTime(oldBooking.start)} com {oldTrainerName ?? 'trainer'}
          </p>
          <p
            className="text-small text-muted"
            style={{ marginTop: 'var(--space-xs)' }}
          >
            Escolha um novo horário abaixo. A sessão atual será cancelada
            automaticamente quando você confirmar.
          </p>
        </div>
      )}

      <p className="text-micro">Agendar</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Próximos horários</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {unlimited
          ? `Acesso ilimitado · plano renova em ${daysUntilEnd} dias`
          : monthly
            ? `${effectiveCredits} créditos este mês · repõem no início do próximo mês`
            : `${effectiveCredits} créditos · plano renova em ${daysUntilEnd} dias`}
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

      <p className="booking-section-label">horários disponíveis</p>
      {visibleSlots.length === 0 ? (
        <div className="booking-empty">
          <p className="text-small text-muted">
            Nenhum horário disponível neste dia. Tente outro dia ou trainer.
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
                {selectedTrainerId === null && (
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
          onClick={pickSlot}
          disabled={!selectedSlotKey}
        >
          Confirmar
        </button>
      </div>
    </div>
  );
}

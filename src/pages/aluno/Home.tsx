import type { CSSProperties } from 'react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import {
  daysUntilCycleEnd,
  getCurrentCycle,
  getUpcomingBookings,
  isUnlimitedCycle,
} from '../../lib/student';
import {
  getEffectiveCreditsRemaining,
  hasMonthlyReset,
} from '../../lib/cycles';
import { capitalize, formatBRL, formatDate } from '../../lib/format';
import { BookingCard } from '../../components/BookingCard';
import { CancelSheet } from '../../components/CancelSheet';
import { ContactStudio } from '../../components/ContactStudio';
import type { Booking, PlanCycle, Student } from '../../types';

function displayPlanName(name: string): string {
  if (!name) return name;
  return `${name.charAt(0).toUpperCase()}${name.slice(1).toLowerCase()}`;
}

function getMonthlyCost(cycle: PlanCycle): number {
  const { price_brl, duration_days } = cycle.plan_snapshot;
  if (duration_days <= 31) return price_brl;
  return Math.round((price_brl * 30) / duration_days);
}

const detailRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: 'var(--space-md)',
  padding: 'var(--space-xs) 0',
};
const detailLabelStyle: CSSProperties = {
  fontSize: 'var(--text-small)',
  color: 'var(--text-soft)',
};
const detailValueStyle: CSSProperties = {
  fontSize: 'var(--text-small)',
  color: 'var(--text)',
  fontWeight: 600,
};

function renewalLabel(days: number): string {
  if (days <= 0) return 'Renova hoje';
  if (days === 1) return 'Renova amanhã';
  return `Renova em ${days} dias`;
}

function expiredLabel(days: number): string {
  const abs = Math.abs(days);
  if (abs === 0) return 'Expirou hoje';
  if (abs === 1) return 'Expirou ontem';
  return `Expirou há ${abs} dias`;
}

function HeroActive({ cycle }: { cycle: PlanCycle }) {
  const days = daysUntilCycleEnd(cycle);
  const unlimited = isUnlimitedCycle(cycle);
  const monthly = hasMonthlyReset(cycle);
  const effective = getEffectiveCreditsRemaining(cycle);
  const total = cycle.plan_snapshot.credits;
  const monthlyCost = getMonthlyCost(cycle);
  const fillPct =
    total !== null && total > 0 && effective !== null
      ? Math.max(0, Math.min(100, Math.round((effective / total) * 100)))
      : 0;

  return (
    <div className="card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-md)',
        }}
      >
        <p className="text-small text-muted">
          {displayPlanName(cycle.plan_snapshot.name)}
        </p>
        <span
          className="badge badge-available"
          style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}
        >
          Ativo
        </span>
      </div>

      <div style={{ marginTop: 'var(--space-md)' }}>
        {unlimited ? (
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 22,
              fontWeight: 500,
            }}
          >
            Acesso ilimitado
          </p>
        ) : (
          <>
            <p style={{ fontSize: 16 }}>
              <strong
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 28,
                  fontWeight: 500,
                  marginRight: 'var(--space-xs)',
                }}
              >
                {effective ?? 0}
              </strong>
              de {total ?? 0} créditos restantes
              {monthly && (
                <span className="text-small text-muted"> · este mês</span>
              )}
            </p>
            <div
              className="capacity-bar"
              role="progressbar"
              aria-valuenow={fillPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${fillPct}% dos créditos restantes`}
              style={{ marginTop: 'var(--space-sm)' }}
            >
              <div
                className="capacity-bar-fill"
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </>
        )}
      </div>

      <div
        style={{
          marginTop: 'var(--space-lg)',
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
        }}
      >
        <div style={detailRowStyle}>
          <span style={detailLabelStyle}>valor</span>
          <span style={detailValueStyle}>{formatBRL(monthlyCost)}</span>
        </div>
        <div style={detailRowStyle}>
          <span style={detailLabelStyle}>renova em</span>
          <span style={detailValueStyle}>
            {days <= 0
              ? `vence hoje · ${formatDate(cycle.end_date, 'dd/MM')}`
              : `${days} ${days === 1 ? 'dia' : 'dias'} · ${formatDate(cycle.end_date, 'dd/MM')}`}
          </span>
        </div>
      </div>

      <Link
        to="/aluno/agendar"
        className="btn btn-primary btn-block"
        style={{ marginTop: 'var(--space-lg)' }}
      >
        Agendar sessão
      </Link>
    </div>
  );
}

function HeroNoCredits({ cycle }: { cycle: PlanCycle }) {
  const days = daysUntilCycleEnd(cycle);
  const monthly = hasMonthlyReset(cycle);
  return (
    <div className="card stack-sm">
      <p className="text-micro">
        {monthly ? 'Créditos deste mês' : 'Créditos restantes'}
      </p>
      <p
        className="heading-display"
        style={{ color: 'var(--state-cancelled)' }}
      >
        0
      </p>
      <p className="text-small">{cycle.plan_snapshot.name}</p>
      <p className="text-small text-muted">
        {monthly ? 'Repõe no início do próximo mês' : renewalLabel(days)}
      </p>
      <p
        className="text-small"
        style={{ marginTop: 'var(--space-xs)', color: 'var(--text-soft)' }}
      >
        {monthly
          ? 'Você usou todos os créditos deste mês. No início do próximo mês os créditos voltam automaticamente.'
          : 'Você usou todos os créditos do ciclo. Para agendar mais, fale com a studio.'}
      </p>
      {!monthly && <ContactStudio />}
    </div>
  );
}

function HeroPending({ cycle }: { cycle: PlanCycle }) {
  return (
    <div className="card card-status is-pending stack-sm">
      <span className="badge badge-pending" style={{ alignSelf: 'flex-start' }}>
        <span className="badge-dot" />
        Aguardando pagamento
      </span>
      <p
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 22,
          marginTop: 'var(--space-xs)',
        }}
      >
        {cycle.plan_snapshot.name}
      </p>
      <p className="text-small text-muted">
        {formatBRL(cycle.plan_snapshot.price_brl)} ·{' '}
        {cycle.plan_snapshot.credits === null
          ? 'ilimitado'
          : `${cycle.plan_snapshot.credits} créditos`}
      </p>
      <p className="text-small" style={{ color: 'var(--text-soft)' }}>
        Seu plano será ativado assim que o pagamento for confirmado pela studio.
      </p>
      <ContactStudio
        variant="primary"
        message="Olá! Quero confirmar o pagamento do meu plano."
      />
    </div>
  );
}

function HeroExpired({ cycle }: { cycle: PlanCycle }) {
  const days = daysUntilCycleEnd(cycle);
  return (
    <div className="card card-status is-cancelled stack-sm">
      <span
        className="badge badge-cancelled"
        style={{ alignSelf: 'flex-start' }}
      >
        <span className="badge-dot" />
        Plano expirado
      </span>
      <p
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 22,
          marginTop: 'var(--space-xs)',
        }}
      >
        {cycle.plan_snapshot.name}
      </p>
      <p className="text-small text-muted">{expiredLabel(days)}</p>
      <p className="text-small" style={{ color: 'var(--text-soft)' }}>
        Para voltar a treinar, renove seu plano com a studio.
      </p>
      <ContactStudio
        variant="primary"
        label="Renovar plano"
        message="Olá! Quero renovar meu plano da Viva Fit."
      />
    </div>
  );
}

function HeroDeactivated() {
  return (
    <div className="card stack-sm">
      <span className="badge badge-full" style={{ alignSelf: 'flex-start' }}>
        <span className="badge-dot" />
        Conta desativada
      </span>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: 22 }}>
        Reative seu acesso
      </p>
      <p className="text-small" style={{ color: 'var(--text-soft)' }}>
        Sua conta está desativada no sistema. Para reativar e voltar a treinar,
        entre em contato com a studio.
      </p>
      <ContactStudio
        variant="primary"
        message="Olá! Gostaria de reativar minha conta na Viva Fit."
      />
    </div>
  );
}

function HeroCard({ student }: { student: Student }) {
  if (student.status === 'inactive') return <HeroDeactivated />;
  const cycle = getCurrentCycle(student);
  if (!cycle) return <HeroDeactivated />;
  if (student.status === 'pending_payment')
    return <HeroPending cycle={cycle} />;
  if (student.status === 'expired') return <HeroExpired cycle={cycle} />;
  const effective = getEffectiveCreditsRemaining(cycle);
  if (effective !== null && effective <= 0) {
    return <HeroNoCredits cycle={cycle} />;
  }
  return <HeroActive cycle={cycle} />;
}

function EmptyUpcoming({ canBook }: { canBook: boolean }) {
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
        Nenhuma sessão agendada
      </p>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {canBook
          ? 'Quando você agendar uma sessão, ela aparece aqui.'
          : 'Quando seu plano estiver ativo, agende uma sessão e ela aparece aqui.'}
      </p>
    </div>
  );
}

export function AlunoHome() {
  const navigate = useNavigate();
  const session = useStore(s => s.session);
  const student = useStore(s =>
    s.students.find(st => st.id === session.current_user_id),
  );
  const trainers = useStore(s => s.trainers);
  const bookings = useStore(s => s.bookings);
  const cancelBooking = useStore(s => s.cancelBooking);
  const pushToast = useToastStore(s => s.push);

  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  if (!student) {
    return <Navigate to="/login" replace />;
  }

  const upcoming = getUpcomingBookings(bookings, student.id);
  const firstName = student.name.split(' ')[0];
  const eyebrow = capitalize(
    format(new Date(), "EEEE '·' d 'de' MMMM", { locale: ptBR }),
  );
  const canBook = student.status === 'active';

  function handleCancelConfirm() {
    if (!cancelTarget) return;
    const ok = cancelBooking({
      booking_id: cancelTarget.id,
      initiated_by: 'student',
    });
    if (ok) {
      pushToast(
        'success',
        cancelTarget.cancellation_window_hours_at_booking
          ? 'Sessão cancelada'
          : 'Sessão cancelada',
      );
    } else {
      pushToast('error', 'Não foi possível cancelar a sessão.');
    }
    setCancelTarget(null);
  }

  return (
    <div className="screen">
      <p className="text-micro">{eyebrow}</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Olá, {firstName}</h1>

      <div style={{ marginTop: 'var(--space-xl)' }}>
        <HeroCard student={student} />
      </div>

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Próximas sessões</h2>

      {upcoming.length === 0 ? (
        <EmptyUpcoming canBook={canBook} />
      ) : (
        <>
          <div className="stack" style={{ marginTop: 'var(--space-lg)' }}>
            {upcoming.slice(0, 5).map(b => {
              const enrolled = bookings.filter(
                bk =>
                  bk.trainer_id === b.trainer_id &&
                  bk.start === b.start &&
                  bk.status === 'confirmed',
              ).length;
              return (
                <BookingCard
                  key={b.id}
                  booking={b}
                  trainer={trainers.find(t => t.id === b.trainer_id)}
                  mode="upcoming"
                  enrolled={enrolled}
                  onCancel={() => setCancelTarget(b)}
                  onReschedule={() =>
                    navigate(`/aluno/agendar?reschedule=${b.id}`)
                  }
                />
              );
            })}
          </div>
          {upcoming.length > 5 && (
            <p
              className="text-small text-muted"
              style={{
                marginTop: 'var(--space-md)',
                textAlign: 'center',
              }}
            >
              +{upcoming.length - 5} sessões adicionais agendadas
            </p>
          )}
        </>
      )}

      {cancelTarget && (
        <CancelSheet
          booking={cancelTarget}
          trainer={trainers.find(t => t.id === cancelTarget.trainer_id)}
          onConfirm={handleCancelConfirm}
          onClose={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}

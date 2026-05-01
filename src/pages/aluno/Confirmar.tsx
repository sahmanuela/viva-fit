import type { CSSProperties } from 'react';
import { differenceInHours, parseISO } from 'date-fns';
import {
  Navigate,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { capitalize, formatDate, formatTime } from '../../lib/format';
import { getCurrentCycle, isUnlimitedCycle } from '../../lib/student';
import { hasMonthlyReset } from '../../lib/cycles';
import { Avatar } from '../../components/Avatar';
import type { BookingFailureReason } from '../../store';

const FAILURE_MESSAGE: Record<BookingFailureReason, string> = {
  student_not_found: 'Aluno não encontrado.',
  trainer_not_found: 'Trainer não encontrado.',
  student_inactive: 'Sua conta não está ativa.',
  no_active_cycle: 'Você não tem um plano ativo.',
  past_plan_validity: 'Esse horário está fora da validade do seu plano.',
  capacity_full: 'A sessão acabou de lotar. Tente outro horário.',
  time_conflict: 'Você já tem uma sessão nesse horário.',
  no_credits: 'Sem créditos disponíveis. Fale com a studio.',
};

type AlertTone = 'warn' | 'danger' | 'info';

function AlertBang({ tone }: { tone: AlertTone }) {
  const color =
    tone === 'danger'
      ? 'var(--state-cancelled)'
      : tone === 'info'
        ? 'var(--primary-500)'
        : 'var(--accent-400)';
  return (
    <span
      aria-hidden="true"
      style={{
        flexShrink: 0,
        width: 'var(--space-xl)',
        height: 'var(--space-xl)',
        borderRadius: 'var(--radius-full)',
        background: color,
        color: 'white',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-sans)',
        fontWeight: 600,
        fontSize: 'var(--text-small)',
        lineHeight: 1,
      }}
    >
      !
    </span>
  );
}

export function AlunoConfirmar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const trainerId = searchParams.get('trainer');
  const start = searchParams.get('start');
  const rescheduleId = searchParams.get('reschedule');

  const session = useStore(s => s.session);
  const student = useStore(s =>
    s.students.find(st => st.id === session.current_user_id),
  );
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === trainerId),
  );
  const oldBooking = useStore(s =>
    rescheduleId ? s.bookings.find(b => b.id === rescheduleId) : undefined,
  );
  const studio = useStore(s => s.studio);
  const createBooking = useStore(s => s.createBooking);
  const rescheduleBooking = useStore(s => s.rescheduleBooking);
  const pushToast = useToastStore(s => s.push);

  const bookings = useStore(s => s.bookings);

  if (!student) return <Navigate to="/login" replace />;
  if (!trainer || !start) return <Navigate to="/aluno/agendar" replace />;

  const cycle = getCurrentCycle(student);
  const unlimited = cycle ? isUnlimitedCycle(cycle) : false;
  const monthly = cycle ? hasMonthlyReset(cycle) : false;

  const enrolled = bookings.filter(
    b =>
      b.trainer_id === trainer.id &&
      b.status === 'confirmed' &&
      b.start === start &&
      b.id !== oldBooking?.id,
  ).length;

  let withinWindowOld = false;
  if (oldBooking) {
    withinWindowOld =
      differenceInHours(parseISO(oldBooking.start), new Date()) <
      oldBooking.cancellation_window_hours_at_booking;
  }

  function confirm() {
    if (oldBooking) {
      const r = rescheduleBooking({
        booking_id: oldBooking.id,
        new_trainer_id: trainerId!,
        new_start: start!,
      });
      if (r.ok) {
        pushToast('success', 'Sessão remarcada');
        navigate('/aluno');
      } else {
        pushToast('error', FAILURE_MESSAGE[r.reason]);
      }
      return;
    }
    const r = createBooking({
      student_id: student!.id,
      trainer_id: trainerId!,
      start: start!,
    });
    if (r.ok) {
      pushToast('success', 'Sessão confirmada');
      navigate('/aluno');
    } else {
      pushToast('error', FAILURE_MESSAGE[r.reason]);
    }
  }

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

  const planName = cycle?.plan_snapshot.name;

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>
      <p className="text-micro">{oldBooking ? 'Remarcar' : 'Revisão'}</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>
        {oldBooking ? 'Remarcar sessão' : 'Confirmar sessão'}
      </h1>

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
          <p className="text-micro">Treinando com</p>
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
            <span style={detailValue}>
              {studio.session_duration_minutes} min
            </span>
          </div>
          <div style={detailRow}>
            <span style={detailLabel}>Inscritos</span>
            <span style={detailValue}>
              {enrolled}/{trainer.capacity}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 'var(--space-md)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-md)',
          padding: '0 var(--space-xs)',
        }}
      >
        {unlimited ? (
          <>
            <AlertBang tone="info" />
            <p className="text-small">
              Plano <strong>{planName}</strong> · acesso ilimitado, nenhum
              crédito é debitado.
            </p>
          </>
        ) : oldBooking && withinWindowOld ? (
          <>
            <AlertBang tone="danger" />
            <p className="text-small">
              A sessão original está dentro da janela de{' '}
              {oldBooking.cancellation_window_hours_at_booking}h. O crédito
              original será perdido e um novo será usado nessa sessão!
            </p>
          </>
        ) : oldBooking ? (
          <>
            <AlertBang tone="info" />
            <p className="text-small">
              O crédito da sessão original segue para essa nova sessão sem
              custo extra.
            </p>
          </>
        ) : monthly ? (
          <>
            <AlertBang tone="warn" />
            <p className="text-small">
              <strong>1 crédito</strong> será debitado dos créditos deste mês
              do seu <strong>{planName}</strong>!
            </p>
          </>
        ) : (
          <>
            <AlertBang tone="warn" />
            <p className="text-small">
              <strong>1 crédito</strong> será debitado do seu{' '}
              <strong>{planName}</strong>!
            </p>
          </>
        )}
      </div>

      <div
        style={{
          marginTop: 'var(--space-xl)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-sm)',
        }}
      >
        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={confirm}
        >
          {oldBooking ? 'Confirmar nova sessão' : 'Confirmar sessão'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => navigate(-1)}
        >
          Voltar
        </button>
      </div>
    </div>
  );
}

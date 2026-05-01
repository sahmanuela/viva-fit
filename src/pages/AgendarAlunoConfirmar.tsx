import type { CSSProperties } from 'react';
import {
  Navigate,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useStore } from '../store';
import { useToastStore } from '../store/toast';
import { capitalize, formatDate, formatTime } from '../lib/format';
import { getCurrentCycle, isUnlimitedCycle } from '../lib/student';
import {
  getEffectiveCreditsRemaining,
  hasMonthlyReset,
} from '../lib/cycles';
import { Avatar } from '../components/Avatar';
import type { BookingFailureReason } from '../store';

const FAILURE_MESSAGE: Record<BookingFailureReason, string> = {
  student_not_found: 'Aluno não encontrado.',
  trainer_not_found: 'Trainer não encontrado.',
  student_inactive: 'Aluno não está ativo.',
  no_active_cycle: 'Aluno não tem um plano ativo.',
  past_plan_validity: 'Esse horário está fora da validade do plano do aluno.',
  capacity_full: 'A sessão acabou de lotar. Tente outro horário.',
  time_conflict: 'O aluno já tem uma sessão nesse horário.',
  no_credits: 'Aluno sem créditos disponíveis.',
};

type AlertTone = 'warn' | 'info';

function AlertBang({ tone }: { tone: AlertTone }) {
  const color =
    tone === 'info' ? 'var(--primary-500)' : 'var(--accent-400)';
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

export function AgendarAlunoConfirmar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const studentId = searchParams.get('student');
  const trainerId = searchParams.get('trainer');
  const start = searchParams.get('start');

  const session = useStore(s => s.session);
  const role = session.current_role;
  const homePath = role === 'admin' ? '/admin' : '/trainer';
  const pickerPath =
    role === 'admin' ? '/admin/agendar-aluno' : '/trainer/agendar-aluno';

  const student = useStore(s =>
    s.students.find(st => st.id === studentId),
  );
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === trainerId),
  );
  const studio = useStore(s => s.studio);
  const bookings = useStore(s => s.bookings);
  const createBooking = useStore(s => s.createBooking);
  const pushToast = useToastStore(s => s.push);

  if (role !== 'trainer' && role !== 'admin') {
    return <Navigate to="/login" replace />;
  }
  if (!student || !trainer || !start) {
    return <Navigate to={pickerPath} replace />;
  }

  const cycle = getCurrentCycle(student);
  const unlimited = cycle ? isUnlimitedCycle(cycle) : false;
  const monthly = cycle ? hasMonthlyReset(cycle) : false;
  const effectiveCredits = cycle ? getEffectiveCreditsRemaining(cycle) : null;
  const planName = cycle?.plan_snapshot.name;

  const enrolled = bookings.filter(
    b =>
      b.trainer_id === trainer.id &&
      b.status === 'confirmed' &&
      b.start === start,
  ).length;

  function confirm() {
    const r = createBooking({
      student_id: student!.id,
      trainer_id: trainer!.id,
      start: start!,
    });
    if (r.ok) {
      pushToast(
        'success',
        `Sessão confirmada para ${student!.name.split(' ')[0]}`,
      );
      navigate(homePath);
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

  const creditsLabel = unlimited
    ? 'Acesso ilimitado'
    : monthly
      ? 'Créditos deste mês'
      : 'Créditos no ciclo';

  const creditsValue = unlimited
    ? planName ?? '—'
    : effectiveCredits !== null
      ? `${effectiveCredits}`
      : '—';

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>
      <p className="text-micro">Revisão</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Confirmar sessão</h1>

      <div
        className="card"
        style={{
          marginTop: 'var(--space-xl)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-md)',
        }}
      >
        <Avatar name={student.name} size={48} fontSize={16} />
        <div>
          <p className="text-micro">Agendando para</p>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--text-h2)',
              fontWeight: 500,
              marginTop: 'var(--space-xs)',
              lineHeight: 1.2,
            }}
          >
            {student.name}
          </p>
        </div>
      </div>

      <div
        className="card"
        style={{
          marginTop: 'var(--space-md)',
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
          <p className="text-micro">Com o trainer</p>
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

      <div className="card" style={{ marginTop: 'var(--space-md)' }}>
        <p className="text-micro">Plano do aluno</p>
        <div
          style={{
            marginTop: 'var(--space-md)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-sm)',
          }}
        >
          <div style={detailRow}>
            <span style={detailLabel}>Plano</span>
            <span style={detailValue}>{planName ?? '—'}</span>
          </div>
          <div style={detailRow}>
            <span style={detailLabel}>{creditsLabel}</span>
            <span style={detailValue}>{creditsValue}</span>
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
              crédito será debitado.
            </p>
          </>
        ) : monthly ? (
          <>
            <AlertBang tone="warn" />
            <p className="text-small">
              <strong>1 crédito</strong> será debitado dos créditos deste mês do
              plano <strong>{planName}</strong> do aluno.
            </p>
          </>
        ) : (
          <>
            <AlertBang tone="warn" />
            <p className="text-small">
              <strong>1 crédito</strong> será debitado do plano{' '}
              <strong>{planName}</strong> do aluno.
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
          Confirmar sessão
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

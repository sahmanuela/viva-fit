import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { ADMIN_ACTOR } from '../../lib/admin';
import { formatBRL, formatDate } from '../../lib/format';
import {
  daysUntilCycleEnd,
  getCurrentCycle,
  isUnlimitedCycle,
} from '../../lib/student';
import {
  getEffectiveCreditsRemaining,
  hasMonthlyReset,
} from '../../lib/cycles';
import { Avatar } from '../../components/Avatar';
import { StudentInfoSheet } from '../../components/StudentInfoSheet';
import { AssignPlanSheet } from '../../components/AssignPlanSheet';
import { AdjustCreditsSheet } from '../../components/AdjustCreditsSheet';
import { ConfirmDeactivateSheet } from '../../components/ConfirmDeactivateSheet';
import { ConfirmPaymentSheet } from '../../components/ConfirmPaymentSheet';
import type { AuditEntry, PlanCycle, Student } from '../../types';

const AUDIT_LABEL: Record<AuditEntry['type'], string> = {
  plan_assigned: 'Plano atribuído',
  plan_renewed: 'Plano renovado',
  payment_confirmed: 'Pagamento confirmado',
  credit_adjustment: 'Ajuste de créditos',
  deactivated: 'Conta desativada',
  reactivated: 'Conta reativada',
};

const STATUS_BADGE: Record<
  PlanCycle['status'],
  { label: string; className: string }
> = {
  active: { label: 'Ativo', className: 'badge badge-available' },
  pending_payment: { label: 'Aguardando', className: 'badge badge-pending' },
  expired: { label: 'Expirado', className: 'badge badge-cancelled' },
  closed: { label: 'Encerrado', className: 'badge badge-full' },
};

function formatMonthYear(iso: string): string {
  return format(parseISO(iso), 'MMM/yyyy', { locale: ptBR }).replace('.', '');
}

function getEarliestCycleStart(student: Student): string | null {
  const earliest = student.plan_cycles
    .slice()
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
  return earliest?.start_date ?? null;
}

function getStudentSubtitle(student: Student): string {
  const earliest = getEarliestCycleStart(student);
  const since = earliest ? formatMonthYear(earliest) : null;
  switch (student.status) {
    case 'active':
      return since ? `Aluna ativa desde ${since}` : 'Aluna ativa';
    case 'pending_payment':
      return 'Aguardando confirmação de pagamento';
    case 'expired':
      return since
        ? `Plano expirado · estuda aqui desde ${since}`
        : 'Plano expirado';
    case 'inactive':
      return since
        ? `Conta desativada · estava no estúdio desde ${since}`
        : 'Conta desativada';
  }
}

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

function PlanCard({
  student,
  cycle,
  onRenew,
  onAdjustCredits,
}: {
  student: Student;
  cycle: PlanCycle | null;
  onRenew: () => void;
  onAdjustCredits: () => void;
}) {
  if (!cycle) {
    return (
      <div className="card" style={{ marginTop: 'var(--space-md)' }}>
        <p className="text-small text-muted">Sem plano ativo</p>
        <p
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 500,
            marginTop: 'var(--space-xs)',
          }}
        >
          Atribuir um plano
        </p>
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Escolha um plano para ativar a conta.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-block"
          style={{ marginTop: 'var(--space-lg)' }}
          onClick={onRenew}
        >
          Atribuir plano
        </button>
      </div>
    );
  }

  const unlimited = isUnlimitedCycle(cycle);
  const monthly = hasMonthlyReset(cycle);
  const effective = getEffectiveCreditsRemaining(cycle);
  const total = cycle.plan_snapshot.credits;
  const days = daysUntilCycleEnd(cycle);
  const monthlyCost = getMonthlyCost(cycle);
  const fillPct =
    total !== null && total > 0 && effective !== null
      ? Math.max(0, Math.min(100, Math.round((effective / total) * 100)))
      : 0;
  const status = STATUS_BADGE[cycle.status];
  const isActiveLike = cycle.status === 'active';

  return (
    <div className="card" style={{ marginTop: 'var(--space-md)' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-md)',
        }}
      >
        <p className="text-small text-muted">
          Plano {displayPlanName(cycle.plan_snapshot.name).replace(/^Plano\s+/i, '')}
        </p>
        <span className={status.className}>{status.label}</span>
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
          <span style={detailLabelStyle}>mensalidade</span>
          <span style={detailValueStyle}>{formatBRL(monthlyCost)}</span>
        </div>

        {isActiveLike && (
          <div style={detailRowStyle}>
            <span style={detailLabelStyle}>renova em</span>
            <span style={detailValueStyle}>
              {days <= 0
                ? `vence hoje · ${formatDate(cycle.end_date, 'dd/MM')}`
                : `${days} ${days === 1 ? 'dia' : 'dias'} · ${formatDate(cycle.end_date, 'dd/MM')}`}
            </span>
          </div>
        )}
        {cycle.status === 'expired' && (
          <div style={detailRowStyle}>
            <span style={detailLabelStyle}>venceu em</span>
            <span style={detailValueStyle}>
              {formatDate(cycle.end_date, 'dd/MM/yyyy')}
            </span>
          </div>
        )}
        {cycle.status === 'closed' && (
          <div style={detailRowStyle}>
            <span style={detailLabelStyle}>encerrado em</span>
            <span style={detailValueStyle}>
              {formatDate(cycle.end_date, 'dd/MM/yyyy')}
            </span>
          </div>
        )}

        {cycle.payment ? (
          <div style={detailRowStyle}>
            <span style={detailLabelStyle}>Pago via</span>
            <span style={detailValueStyle}>
              {cycle.payment.method.toUpperCase()} em{' '}
              {formatDate(cycle.payment.date, 'dd/MM/yyyy')}
            </span>
          </div>
        ) : student.status === 'pending_payment' ? (
          <div style={detailRowStyle}>
            <span style={detailLabelStyle}>Pagamento</span>
            <span
              style={{
                ...detailValueStyle,
                color: 'var(--state-pending)',
              }}
            >
              Aguardando confirmação
            </span>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        className="btn btn-primary btn-block"
        style={{ marginTop: 'var(--space-lg)' }}
        onClick={onRenew}
      >
        Renovar / trocar plano
      </button>
      {!unlimited && cycle.credits_remaining !== null && (
        <button
          type="button"
          className="btn btn-secondary btn-block"
          style={{ marginTop: 'var(--space-sm)' }}
          onClick={onAdjustCredits}
        >
          Ajustar créditos
        </button>
      )}
    </div>
  );
}

export function AdminAlunoDetalhe() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const student = useStore(s => s.students.find(st => st.id === id));
  const updateInfo = useStore(s => s.updateStudentInfo);
  const assignPlan = useStore(s => s.assignPlanToStudent);
  const confirmPayment = useStore(s => s.confirmPendingPayment);
  const adjustCredits = useStore(s => s.adjustStudentCredits);
  const deactivate = useStore(s => s.deactivateStudent);
  const pushToast = useToastStore(s => s.push);

  const [editing, setEditing] = useState(false);
  const [assigningPlan, setAssigningPlan] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);

  if (!student) {
    return <Navigate to="/admin/alunos" replace />;
  }

  const cycle = getCurrentCycle(student);
  const isRenewal = cycle !== null;
  const auditSorted = [...student.audit_log].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp),
  );

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>

      <div className="card" style={{ marginTop: 'var(--space-md)' }}>
        <div
          className="row"
          style={{ gap: 'var(--space-md)', alignItems: 'center' }}
        >
          <Avatar name={student.name} size={48} fontSize={16} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 20,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              {student.name}
            </p>
            <p
              className="text-small text-muted"
              style={{ marginTop: 2 }}
            >
              {getStudentSubtitle(student)}
            </p>
          </div>
        </div>
        <div
          style={{
            margin: 'var(--space-md) 0',
            borderTop: '1px solid var(--border-soft)',
          }}
        />
        <p className="text-small text-muted">
          <a href={`tel:${student.phone.replace(/\D/g, '')}`}>
            {student.phone}
          </a>
          <span aria-hidden="true" style={{ margin: '0 var(--space-sm)' }}>
            •
          </span>
          <a href={`mailto:${student.email}`}>{student.email}</a>
        </p>
      </div>

      <PlanCard
        student={student}
        cycle={cycle}
        onRenew={() => setAssigningPlan(true)}
        onAdjustCredits={() => setAdjusting(true)}
      />

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Ações</h2>
      <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
        {student.status === 'pending_payment' && (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => setConfirmPaymentOpen(true)}
          >
            Confirmar pagamento (PIX)
          </button>
        )}

        <button
          type="button"
          className="btn btn-secondary btn-block"
          onClick={() => setEditing(true)}
        >
          Editar dados de contato
        </button>

        {student.status !== 'inactive' && (
          <button
            type="button"
            className="btn btn-secondary btn-block"
            style={{
              color: 'var(--state-cancelled)',
              borderColor: 'var(--state-cancelled)',
            }}
            onClick={() => setDeactivateOpen(true)}
          >
            Desativar aluno
          </button>
        )}
      </div>

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Histórico</h2>
      {auditSorted.length === 0 ? (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-md)' }}
        >
          Nenhuma operação registrada ainda.
        </p>
      ) : (
        <div
          className="card"
          style={{ marginTop: 'var(--space-md)', padding: '0 var(--space-lg)' }}
        >
          {auditSorted.map(a => (
            <div key={a.id} className="credit-row">
              <p className="text-micro credit-row-date">
                {formatDate(a.timestamp, 'dd/MM')}
              </p>
              <p
                className={
                  a.delta === undefined
                    ? 'credit-row-delta is-neutral'
                    : a.delta > 0
                      ? 'credit-row-delta is-positive'
                      : 'credit-row-delta is-negative'
                }
              >
                {a.delta === undefined
                  ? '—'
                  : a.delta > 0
                    ? `+${a.delta}`
                    : `${a.delta}`}
              </p>
              <div className="credit-row-body">
                <p className="text-small" style={{ color: 'var(--text)' }}>
                  {AUDIT_LABEL[a.type]}
                </p>
                <p
                  className="text-small text-muted"
                  style={{ marginTop: 2 }}
                >
                  {a.actor}
                  {a.note ? ` · ${a.note}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <StudentInfoSheet
          initial={student}
          onClose={() => setEditing(false)}
          onSubmit={input => {
            updateInfo(student.id, input);
            setEditing(false);
            pushToast('success', 'Dados atualizados');
          }}
        />
      )}

      {assigningPlan && (
        <AssignPlanSheet
          studentId={student.id}
          isRenewal={isRenewal}
          onClose={() => setAssigningPlan(false)}
          onSubmit={({ plan_id, payment }) => {
            const ok = assignPlan({
              student_id: student.id,
              plan_id,
              payment,
              actor: ADMIN_ACTOR,
            });
            setAssigningPlan(false);
            if (ok) {
              pushToast(
                'success',
                payment
                  ? isRenewal
                    ? 'Plano renovado · aluno ativo'
                    : 'Plano atribuído · aluno ativo'
                  : 'Plano atribuído · aguardando pagamento',
              );
            }
          }}
        />
      )}

      {adjusting && (
        <AdjustCreditsSheet
          onClose={() => setAdjusting(false)}
          onSubmit={({ delta, note }) => {
            const ok = adjustCredits({
              student_id: student.id,
              delta,
              note,
              actor: ADMIN_ACTOR,
            });
            setAdjusting(false);
            if (ok) {
              pushToast(
                'success',
                `${delta > 0 ? '+' : ''}${delta} crédito(s) aplicados`,
              );
            }
          }}
        />
      )}

      {deactivateOpen && (
        <ConfirmDeactivateSheet
          studentName={student.name}
          onClose={() => setDeactivateOpen(false)}
          onConfirm={() => {
            deactivate({ student_id: student.id, actor: ADMIN_ACTOR });
            setDeactivateOpen(false);
            pushToast('info', `${student.name.split(' ')[0]} desativada`);
          }}
        />
      )}

      {confirmPaymentOpen && cycle && (
        <ConfirmPaymentSheet
          studentName={student.name}
          planName={cycle.plan_snapshot.name}
          amountBrl={cycle.plan_snapshot.price_brl}
          onClose={() => setConfirmPaymentOpen(false)}
          onConfirm={() => {
            const ok = confirmPayment({
              student_id: student.id,
              payment: {
                method: 'pix',
                date: new Date().toISOString().slice(0, 10),
              },
              actor: ADMIN_ACTOR,
            });
            setConfirmPaymentOpen(false);
            if (ok) pushToast('success', 'Pagamento confirmado');
          }}
        />
      )}
    </div>
  );
}

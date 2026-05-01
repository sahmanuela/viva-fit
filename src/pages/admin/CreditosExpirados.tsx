import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { ADMIN_ACTOR, getExpiredCycles } from '../../lib/admin';
import { formatDate } from '../../lib/format';
import { AdjustCreditsSheet } from '../../components/AdjustCreditsSheet';
import type { Student } from '../../types';

export function AdminCreditosExpirados() {
  const navigate = useNavigate();
  const students = useStore(s => s.students);
  const adjustCredits = useStore(s => s.adjustStudentCredits);
  const pushToast = useToastStore(s => s.push);

  const [restoreTarget, setRestoreTarget] = useState<{
    student: Student;
    amount: number;
    fromCycleName: string;
  } | null>(null);

  const expired = getExpiredCycles(students);

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>

      <p className="text-micro">Créditos expirados</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>
        Ciclos com créditos perdidos
      </h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Estes alunos terminaram o ciclo com créditos não utilizados. Você pode
        restaurar parte ou tudo no ciclo atual via ajuste manual.
      </p>

      {expired.length === 0 ? (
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
            Nenhum crédito expirado
          </p>
        </div>
      ) : (
        <div className="stack" style={{ marginTop: 'var(--space-lg)' }}>
          {expired.map(({ student, cycle }) => {
            const lost = cycle.credits_remaining ?? 0;
            const canRestore = student.current_plan_cycle_id !== null;
            return (
              <div key={`${student.id}_${cycle.id}`} className="card">
                <p className="text-micro">{cycle.plan_snapshot.name}</p>
                <p
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 18,
                    fontWeight: 500,
                    marginTop: 'var(--space-xs)',
                  }}
                >
                  {student.name}
                </p>
                <p
                  className="text-small text-muted"
                  style={{ marginTop: 'var(--space-xs)' }}
                >
                  Ciclo encerrado em {formatDate(cycle.end_date)} ·{' '}
                  <strong style={{ color: 'var(--state-cancelled)' }}>
                    {lost} crédito{lost === 1 ? '' : 's'} perdido
                    {lost === 1 ? '' : 's'}
                  </strong>
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 'var(--space-md)' }}
                  disabled={!canRestore}
                  onClick={() =>
                    setRestoreTarget({
                      student,
                      amount: lost,
                      fromCycleName: cycle.plan_snapshot.name,
                    })
                  }
                  title={
                    canRestore
                      ? undefined
                      : 'Atribua um plano novo antes de restaurar créditos.'
                  }
                >
                  Restaurar {lost} crédito{lost === 1 ? '' : 's'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {restoreTarget && (
        <AdjustCreditsSheet
          defaultDelta={restoreTarget.amount}
          defaultNote={`Restauração do ciclo ${restoreTarget.fromCycleName}`}
          onClose={() => setRestoreTarget(null)}
          onSubmit={({ delta, note }) => {
            const ok = adjustCredits({
              student_id: restoreTarget.student.id,
              delta,
              note,
              actor: ADMIN_ACTOR,
            });
            setRestoreTarget(null);
            if (ok) {
              pushToast(
                'success',
                `+${delta} crédito(s) restaurado(s) para ${restoreTarget.student.name.split(' ')[0]}`,
              );
            } else {
              pushToast('error', 'Não foi possível aplicar o ajuste.');
            }
          }}
        />
      )}
    </div>
  );
}

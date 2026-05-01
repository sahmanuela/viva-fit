import { capitalize, formatDate, formatTime } from '../lib/format';
import type { Booking, Student } from '../types';

type Props = {
  cancellations: Booking[];
  students: Student[];
  onConfirm: () => void;
  onClose: () => void;
};

export function CascadeConfirmSheet({
  cancellations,
  students,
  onConfirm,
  onClose,
}: Props) {
  const count = cancellations.length;
  return (
    <>
      <div
        className="sheet-overlay sheet-overlay-nested"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="sheet is-nested"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cascade-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Atenção</p>
        <h2 id="cascade-title" style={{ marginTop: 'var(--space-xs)' }}>
          {count === 1
            ? '1 sessão será cancelada'
            : `${count} sessões serão canceladas`}
        </h2>
        <p
          className="text-small"
          style={{
            marginTop: 'var(--space-sm)',
            color: 'var(--text-soft)',
          }}
        >
          Os alunos abaixo serão notificados e seus créditos devolvidos
          automaticamente.
        </p>

        <div className="cascade-list">
          {cancellations
            .sort((a, b) => a.start.localeCompare(b.start))
            .map(b => {
              const student = students.find(s => s.id === b.student_id);
              return (
                <div key={b.id} className="cascade-list-item">
                  <p className="text-small" style={{ fontWeight: 500 }}>
                    {capitalize(formatDate(b.start, "EEE',' d 'de' MMMM"))} ·{' '}
                    {formatTime(b.start)}
                  </p>
                  <p
                    className="text-small text-muted"
                    style={{ marginTop: 2 }}
                  >
                    {student?.name ?? 'Aluno'}
                  </p>
                </div>
              );
            })}
        </div>

        <div
          style={{
            marginTop: 'var(--space-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-sm)',
          }}
        >
          <button
            type="button"
            className="btn btn-destructive btn-block"
            onClick={onConfirm}
          >
            Cancelar {count} {count === 1 ? 'sessão' : 'sessões'} e devolver
            créditos
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={onClose}
          >
            Voltar
          </button>
        </div>
      </div>
    </>
  );
}

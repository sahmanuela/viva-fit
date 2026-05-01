type Props = {
  studentName: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDeactivateSheet({
  studentName,
  onConfirm,
  onClose,
}: Props) {
  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-deactivate-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Desativar aluno</p>
        <h2
          id="confirm-deactivate-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Desativar {studentName}?
        </h2>
        <div className="sheet-info" style={{ marginTop: 'var(--space-lg)' }}>
          <p className="text-small" style={{ color: 'var(--text-soft)' }}>
            O aluno some das listas ativas e não pode mais agendar. O ciclo
            atual é encerrado, mas todo o histórico fica preservado. Para
            reativar, basta atribuir um novo plano.
          </p>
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
            className="btn btn-destructive btn-block"
            onClick={onConfirm}
          >
            Sim, desativar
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

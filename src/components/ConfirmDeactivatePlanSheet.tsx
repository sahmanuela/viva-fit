type Props = {
  planName: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDeactivatePlanSheet({
  planName,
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
        aria-labelledby="confirm-deactivate-plan-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Desativar plano</p>
        <h2
          id="confirm-deactivate-plan-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Desativar {planName}?
        </h2>
        <div className="sheet-info" style={{ marginTop: 'var(--space-lg)' }}>
          <p className="text-small" style={{ color: 'var(--text-soft)' }}>
            O plano deixa de aparecer no catálogo para novas contratações.
            Alunos que já estão neste plano seguem com as condições atuais
            até o fim do ciclo. Você pode reativar quando quiser.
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

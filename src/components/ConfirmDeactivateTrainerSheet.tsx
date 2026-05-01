type Props = {
  trainerName: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDeactivateTrainerSheet({
  trainerName,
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
        aria-labelledby="confirm-deactivate-trainer-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Desativar personal trainer</p>
        <h2
          id="confirm-deactivate-trainer-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Desativar {trainerName}?
        </h2>
        <div className="sheet-info" style={{ marginTop: 'var(--space-lg)' }}>
          <p className="text-small" style={{ color: 'var(--text-soft)' }}>
            O trainer some das listas ativas e não pode mais receber novas
            sessões. Sessões já agendadas continuam no calendário. Para retomar,
            é só reativar a conta.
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

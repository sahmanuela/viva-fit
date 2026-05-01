import { formatBRL } from '../lib/format';

type Props = {
  studentName: string;
  planName: string;
  amountBrl: number;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmPaymentSheet({
  studentName,
  planName,
  amountBrl,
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
        aria-labelledby="confirm-payment-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Confirmar pagamento</p>
        <h2
          id="confirm-payment-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Pagamento de {studentName}?
        </h2>
        <div className="sheet-info" style={{ marginTop: 'var(--space-lg)' }}>
          <p className="text-small" style={{ color: 'var(--text-soft)' }}>
            Confirmar recebimento de <strong>{formatBRL(amountBrl)}</strong>{' '}
            via PIX referente ao <strong>{planName}</strong>. A conta vai
            ativar imediatamente e os créditos serão liberados pra agendamento.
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
            className="btn btn-primary btn-block"
            onClick={onConfirm}
          >
            Confirmar pagamento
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

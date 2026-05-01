import { capitalize, formatDate, formatTime } from '../lib/format';
import type { OneOffBlock } from '../types';

type Props = {
  block: OneOffBlock;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmRemoveOneOffSheet({ block, onConfirm, onClose }: Props) {
  const startDay = block.start.slice(0, 10);
  const endDay = block.end.slice(0, 10);
  const sameDay = startDay === endDay;
  const summary = sameDay
    ? `${capitalize(formatDate(block.start, "EEE',' d 'de' MMMM"))} · ${formatTime(block.start)}–${formatTime(block.end)}`
    : `${capitalize(formatDate(block.start, "d 'de' MMMM"))} ${formatTime(block.start)} → ${capitalize(formatDate(block.end, "d 'de' MMMM"))} ${formatTime(block.end)}`;

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-remove-oneoff-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Cancelar bloqueio</p>
        <h2
          id="confirm-remove-oneoff-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Tem certeza?
        </h2>

        <div className="sheet-info" style={{ marginTop: 'var(--space-lg)' }}>
          <p className="text-small" style={{ fontWeight: 500 }}>
            {summary}
          </p>
          {block.reason && (
            <p
              className="text-small text-muted"
              style={{ marginTop: 'var(--space-xs)' }}
            >
              {block.reason}
            </p>
          )}
        </div>

        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-md)' }}
        >
          O horário volta a ficar disponível para os alunos. Sessões já
          canceladas por este bloqueio não são restauradas automaticamente.
        </p>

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
            Sim, cancelar bloqueio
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

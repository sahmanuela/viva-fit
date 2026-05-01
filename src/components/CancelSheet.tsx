import { differenceInHours, parseISO } from 'date-fns';
import { capitalize, formatDate, formatTime } from '../lib/format';
import type { Booking, Trainer } from '../types';

type Props = {
  booking: Booking;
  trainer: Trainer | undefined;
  onConfirm: () => void;
  onClose: () => void;
};

export function CancelSheet({ booking, trainer, onConfirm, onClose }: Props) {
  const slotStart = parseISO(booking.start);
  const hoursBefore = differenceInHours(slotStart, new Date());
  const window = booking.cancellation_window_hours_at_booking;
  const withinWindow = hoursBefore < window;

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
        <div className="sheet-handle" aria-hidden="true" />

        <p className="text-micro">Cancelar sessão</p>
        <h2 id="cancel-title" style={{ marginTop: 'var(--space-xs)' }}>
          Cancelar essa sessão?
        </h2>
        <p className="text-small text-muted" style={{ marginTop: 'var(--space-sm)' }}>
          {capitalize(formatDate(booking.start, "EEEE',' d 'de' MMMM"))} ·{' '}
          {formatTime(booking.start)} com {trainer?.name ?? 'trainer'}
        </p>

        <div className="sheet-info" style={{ marginTop: 'var(--space-lg)' }}>
          {withinWindow ? (
            <>
              <p style={{ fontWeight: 500, color: 'var(--state-cancelled)' }}>
                Crédito não será devolvido
              </p>
              <p
                className="text-small"
                style={{ marginTop: 'var(--space-xs)', color: 'var(--text-soft)' }}
              >
                Você está cancelando dentro da janela de {window}h. A vaga é
                liberada para outros alunos, mas o crédito desta sessão é
                consumido.
              </p>
            </>
          ) : (
            <>
              <p style={{ fontWeight: 500, color: 'var(--state-available)' }}>
                Crédito será devolvido
              </p>
              <p
                className="text-small"
                style={{ marginTop: 'var(--space-xs)', color: 'var(--text-soft)' }}
              >
                Cancelamento fora da janela de {window}h. Seu crédito retorna
                ao plano automaticamente.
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
            className="btn btn-destructive btn-block"
            onClick={onConfirm}
          >
            Sim, cancelar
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

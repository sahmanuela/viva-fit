import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { weekdayAbbr } from '../lib/format';
import { validateOneOffBlock } from '../lib/availability';
import { PickerSheet } from './PickerSheet';

type Props = {
  defaultStart?: string;
  onSubmit: (input: { start: string; end: string; reason?: string }) => void;
  onClose: () => void;
};

function defaultDate(offsetDays: number, hour: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function formatDisplay(d: Date): string {
  return `${weekdayAbbr(d)}. ${format(d, "dd 'de' MMMM yyyy '·' HH:mm", { locale: ptBR })}`;
}

function addHours(d: Date, h: number): Date {
  const next = new Date(d);
  next.setHours(next.getHours() + h);
  return next;
}

export function OneOffBlockSheet({ onSubmit, onClose }: Props) {
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);

  function trySubmit() {
    if (!startDate || !endDate) {
      setError('Selecione início e fim do bloqueio.');
      return;
    }
    const startISO = startDate.toISOString();
    const endISO = endDate.toISOString();
    const err = validateOneOffBlock({ start: startISO, end: endISO });
    if (err) {
      setError(err);
      return;
    }
    onSubmit({
      start: startISO,
      end: endISO,
      reason: reason.trim() || undefined,
    });
  }

  const startPickerValue = startDate ?? defaultDate(1, 9);
  const endPickerValue =
    endDate ?? (startDate ? addHours(startDate, 3) : defaultDate(1, 12));

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="oneoff-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Novo bloqueio</p>
        <h2 id="oneoff-title" style={{ marginTop: 'var(--space-xs)' }}>
          Bloquear horário
        </h2>
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          Sessões já agendadas que conflitarem serão canceladas e os créditos
          devolvidos aos alunos.
        </p>

        <div style={{ marginTop: 'var(--space-lg)' }}>
          <div className="field">
            <label className="label" htmlFor="oneoff-start">
              Início
            </label>
            <button
              id="oneoff-start"
              type="button"
              className={`input-button${startDate ? '' : ' is-placeholder'}`}
              onClick={() => setPicker('start')}
            >
              {startDate ? formatDisplay(startDate) : 'Selecionar data e hora'}
            </button>
          </div>

          <div className="field">
            <label className="label" htmlFor="oneoff-end">
              Fim
            </label>
            <button
              id="oneoff-end"
              type="button"
              className={`input-button${endDate ? '' : ' is-placeholder'}`}
              onClick={() => setPicker('end')}
            >
              {endDate ? formatDisplay(endDate) : 'Selecionar data e hora'}
            </button>
          </div>

          <div className="field">
            <label className="label" htmlFor="oneoff-reason">
              Motivo (opcional)
            </label>
            <textarea
              id="oneoff-reason"
              className="textarea"
              placeholder="Ex.: Consulta médica, viagem, evento…"
              value={reason}
              onChange={e => setReason(e.target.value)}
              maxLength={240}
              rows={3}
            />
          </div>

          {error && <p className="field-error">{error}</p>}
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
            className="btn btn-primary btn-block"
            onClick={trySubmit}
          >
            Continuar
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={onClose}
          >
            Cancelar
          </button>
        </div>
      </div>

      {picker === 'start' && (
        <PickerSheet
          mode="datetime"
          title="Início do bloqueio"
          value={startPickerValue}
          onConfirm={d => {
            setStartDate(d);
            setError(null);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
      {picker === 'end' && (
        <PickerSheet
          mode="datetime"
          title="Fim do bloqueio"
          value={endPickerValue}
          onConfirm={d => {
            setEndDate(d);
            setError(null);
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  );
}

import { useState } from 'react';

type Props = {
  defaultDelta?: number;
  defaultNote?: string;
  onSubmit: (input: { delta: number; note: string }) => void;
  onClose: () => void;
};

export function AdjustCreditsSheet({
  defaultDelta = 0,
  defaultNote = '',
  onSubmit,
  onClose,
}: Props) {
  const [delta, setDelta] = useState(String(defaultDelta));
  const [note, setNote] = useState(defaultNote);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const n = Number.parseInt(delta, 10);
    if (Number.isNaN(n) || n === 0) {
      return setError('Informe um valor diferente de zero (ex.: +2 ou -1).');
    }
    if (!note.trim()) {
      return setError('Adicione uma observação curta para o histórico.');
    }
    onSubmit({ delta: n, note: note.trim() });
  }

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adjust-credits-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">Ajuste manual</p>
        <h2
          id="adjust-credits-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          Ajustar créditos
        </h2>
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          Use valores positivos para adicionar (ex.: férias, ajuste por
          imprevisto) e negativos para remover. O ajuste fica registrado no
          histórico do aluno.
        </p>

        <div style={{ marginTop: 'var(--space-lg)' }}>
          <div className="field">
            <label className="label" htmlFor="adjust-delta">
              Variação (créditos)
            </label>
            <input
              id="adjust-delta"
              className="input"
              type="number"
              value={delta}
              onChange={e => {
                setDelta(e.target.value);
                setError(null);
              }}
              placeholder="+2"
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="adjust-note">
              Observação
            </label>
            <input
              id="adjust-note"
              className="input"
              type="text"
              value={note}
              onChange={e => {
                setNote(e.target.value);
                setError(null);
              }}
              placeholder="Ex.: viagem em janeiro"
              maxLength={140}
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
            onClick={submit}
          >
            Aplicar ajuste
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
    </>
  );
}

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { validateDayBlocks } from '../lib/availability';
import type { TimeBlock, Weekday } from '../types';
import {
  PickerSheet,
  formatTimeHHmm,
  parseTimeHHmm,
} from './PickerSheet';

type Props = {
  weekday: Weekday;
  label: string;
  blocks: TimeBlock[];
  /** Optional bounds of the studio operating hours for this day. Omit when
   *  editing the studio operating hours themselves. */
  studioBlocks?: TimeBlock[];
  isEditing: boolean;
  onStartEdit: () => void;
  onCancel: () => void;
  onSave: (newBlocks: TimeBlock[]) => void;
};

function formatBlocks(blocks: TimeBlock[]): string[] {
  return blocks.map(b => `${b.start}–${b.end}`);
}

export function RecurringDayCard({
  label,
  blocks,
  studioBlocks,
  isEditing,
  onStartEdit,
  onCancel,
  onSave,
}: Props) {
  const [draft, setDraft] = useState<TimeBlock[]>(blocks);
  const [error, setError] = useState<string | null>(null);
  const [picker, setPicker] = useState<{
    idx: number;
    key: 'start' | 'end';
  } | null>(null);

  useEffect(() => {
    if (isEditing) {
      setDraft(blocks);
      setError(null);
    }
  }, [isEditing, blocks]);

  if (!isEditing) {
    return (
      <div className="card">
        <div className="day-card-summary">
          <div style={{ flex: 1 }}>
            <p className="text-micro">{label}</p>
            {blocks.length === 0 ? (
              <p
                className="text-small text-muted"
                style={{ marginTop: 'var(--space-xs)' }}
              >
                Sem disponibilidade
              </p>
            ) : (
              <div className="day-card-blocks">
                {formatBlocks(blocks).map(b => (
                  <span key={b} className="day-block-pill">
                    {b}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onStartEdit}
          >
            Editar
          </button>
        </div>
      </div>
    );
  }

  function updateBlock(idx: number, key: 'start' | 'end', value: string) {
    setDraft(d => d.map((b, i) => (i === idx ? { ...b, [key]: value } : b)));
    setError(null);
  }

  function addBlock() {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const last = draft[draft.length - 1];

    let startH: number;
    let startM: number;
    if (last) {
      const [endH, endM] = last.end.split(':').map(s => parseInt(s, 10));
      // 1h gap after the previous block, unless it would push us past 22:00
      // (in which case there's no room for another 1h block — fall back to
      // starting right at the previous end).
      const withGap = endH + 1;
      startH = withGap <= 22 ? withGap : endH;
      startM = endM;
    } else {
      startH = 7;
      startM = 0;
    }

    const endH = startH < 23 ? startH + 1 : 23;
    const endM = startH < 23 ? startM : 59;

    setDraft(d => [
      ...d,
      { start: `${pad(startH)}:${pad(startM)}`, end: `${pad(endH)}:${pad(endM)}` },
    ]);
    setError(null);
  }

  function removeBlock(idx: number) {
    setDraft(d => d.filter((_, i) => i !== idx));
    setError(null);
  }

  function trySave() {
    const err = validateDayBlocks(draft, studioBlocks);
    if (err) {
      setError(err);
      return;
    }
    const sorted = [...draft].sort((a, b) => a.start.localeCompare(b.start));
    onSave(sorted);
  }

  const pickerValue =
    picker && draft[picker.idx]
      ? parseTimeHHmm(draft[picker.idx][picker.key])
      : null;

  return (
    <div className="card">
      <p className="text-micro">{label}</p>

      {draft.length === 0 ? (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          Nenhum bloco. Adicione um para receber bookings nesse dia.
        </p>
      ) : (
        <div className="time-blocks-editor">
          <div className="time-blocks-header">
            <span className="time-blocks-header-label">Início</span>
            <span className="time-blocks-header-spacer" aria-hidden />
            <span className="time-blocks-header-label">Fim</span>
            <span className="time-blocks-header-icon-spacer" aria-hidden />
          </div>
          {draft.map((blk, i) => (
            <div key={i} className="time-input-row">
              <button
                type="button"
                className="input-button time-input-cell"
                onClick={() => setPicker({ idx: i, key: 'start' })}
                aria-label="Início"
              >
                {blk.start}
              </button>
              <span className="time-input-sep">às</span>
              <button
                type="button"
                className="input-button time-input-cell"
                onClick={() => setPicker({ idx: i, key: 'end' })}
                aria-label="Fim"
              >
                {blk.end}
              </button>
              <button
                type="button"
                className="time-input-remove"
                onClick={() => removeBlock(i)}
                aria-label="Remover bloco"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        className="time-blocks-add"
        onClick={addBlock}
      >
        + adicionar bloco
      </button>

      {error && (
        <p className="field-error" style={{ marginTop: 'var(--space-sm)' }}>
          {error}
        </p>
      )}

      <div
        className="row"
        style={{
          marginTop: 'var(--space-md)',
          gap: 'var(--space-sm)',
        }}
      >
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ flex: 1 }}
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ flex: 1 }}
          onClick={trySave}
        >
          Salvar
        </button>
      </div>

      {picker && pickerValue && (
        <PickerSheet
          mode="time"
          title={
            picker.key === 'start'
              ? `Início — ${label.toLowerCase()}`
              : `Fim — ${label.toLowerCase()}`
          }
          value={pickerValue}
          onConfirm={d => {
            updateBlock(picker.idx, picker.key, formatTimeHHmm(d));
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

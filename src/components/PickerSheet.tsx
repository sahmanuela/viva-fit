import { useEffect, useMemo, useState } from 'react';
import {
  addDays,
  differenceInCalendarDays,
  format,
  getDate,
  getDaysInMonth,
  getHours,
  getMinutes,
  getMonth,
  getYear,
  isSameDay,
  parseISO,
  startOfDay,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { capitalize, weekdayAbbr } from '../lib/format';
import { WheelPicker } from './WheelPicker';

type Mode = 'date' | 'time' | 'datetime';

type Props = {
  mode: Mode;
  value: Date;
  onConfirm: (next: Date) => void;
  onClose: () => void;
  title?: string;
  /** Inclusive earliest date (defaults: today − 365 for datetime, current year − 5 for date). */
  minDate?: Date;
  /** Inclusive latest date (defaults: today + 365 for datetime, current year + 5 for date). */
  maxDate?: Date;
};

const MONTHS_PT = Array.from({ length: 12 }, (_, i) =>
  capitalize(format(new Date(2000, i, 1), 'MMMM', { locale: ptBR })),
);

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function clampDay(day: number, month: number, year: number): number {
  const max = getDaysInMonth(new Date(year, month, 1));
  return Math.min(day, max);
}

function defaultTitle(mode: Mode): string {
  if (mode === 'date') return 'Selecione a data';
  if (mode === 'time') return 'Selecione o horário';
  return 'Selecione data e horário';
}

export function PickerSheet({
  mode,
  value,
  onConfirm,
  onClose,
  title,
  minDate,
  maxDate,
}: Props) {
  const [draft, setDraft] = useState<Date>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const hour = getHours(draft);
  const minute = getMinutes(draft);

  return (
    <>
      <div
        className="sheet-overlay sheet-overlay-nested"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="sheet picker-sheet is-nested"
        role="dialog"
        aria-modal="true"
        aria-labelledby="picker-sheet-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <h2 id="picker-sheet-title" className="picker-sheet-title">
          {title ?? defaultTitle(mode)}
        </h2>

        <div className="picker-wheels" role="group">
          <div className="picker-wheels-pill" aria-hidden />
          {mode === 'date' && (
            <DateColumns
              draft={draft}
              setDraft={setDraft}
              minDate={minDate}
              maxDate={maxDate}
            />
          )}
          {mode === 'time' && (
            <TimeColumns
              hour={hour}
              minute={minute}
              setDraft={setDraft}
              draft={draft}
            />
          )}
          {mode === 'datetime' && (
            <>
              <DateRangeColumn
                draft={draft}
                setDraft={setDraft}
                minDate={minDate}
                maxDate={maxDate}
              />
              <TimeColumns
                hour={hour}
                minute={minute}
                setDraft={setDraft}
                draft={draft}
              />
            </>
          )}
        </div>

        <div className="picker-sheet-actions">
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => onConfirm(draft)}
          >
            Confirmar
          </button>
        </div>
      </div>
    </>
  );
}

function DateColumns({
  draft,
  setDraft,
  minDate,
  maxDate,
}: {
  draft: Date;
  setDraft: (d: Date) => void;
  minDate?: Date;
  maxDate?: Date;
}) {
  const day = getDate(draft);
  const month = getMonth(draft);
  const year = getYear(draft);

  const minYear = minDate ? getYear(minDate) : year - 5;
  const maxYear = maxDate ? getYear(maxDate) : year + 5;

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = minYear; y <= maxYear; y++) arr.push(y);
    return arr;
  }, [minYear, maxYear]);

  const days = useMemo(() => {
    const total = getDaysInMonth(new Date(year, month, 1));
    return Array.from({ length: total }, (_, i) => i + 1);
  }, [month, year]);

  return (
    <>
      <WheelPicker
        items={days}
        value={day}
        onChange={d => setDraft(new Date(year, month, clampDay(d, month, year)))}
        getKey={d => d}
        getLabel={d => pad2(d)}
        ariaLabel="dia"
        align="end"
      />
      <WheelPicker
        items={MONTHS_PT.map((label, idx) => ({ idx, label }))}
        value={{ idx: month, label: MONTHS_PT[month] }}
        onChange={m =>
          setDraft(new Date(year, m.idx, clampDay(day, m.idx, year)))
        }
        getKey={m => m.idx}
        getLabel={m => m.label.toLowerCase()}
        ariaLabel="mês"
        flex={1.6}
      />
      <WheelPicker
        items={years}
        value={year}
        onChange={y => setDraft(new Date(y, month, clampDay(day, month, y)))}
        getKey={y => y}
        getLabel={y => String(y)}
        ariaLabel="ano"
        align="start"
      />
    </>
  );
}

function TimeColumns({
  hour,
  minute,
  draft,
  setDraft,
}: {
  hour: number;
  minute: number;
  draft: Date;
  setDraft: (d: Date) => void;
}) {
  return (
    <>
      <WheelPicker
        items={HOURS}
        value={hour}
        onChange={h => {
          const next = new Date(draft);
          next.setHours(h);
          setDraft(next);
        }}
        getKey={h => h}
        getLabel={h => pad2(h)}
        ariaLabel="hora"
        align="end"
        infinite
      />
      <span className="picker-wheels-sep" aria-hidden>
        :
      </span>
      <WheelPicker
        items={MINUTES}
        value={minute}
        onChange={m => {
          const next = new Date(draft);
          next.setMinutes(m);
          setDraft(next);
        }}
        getKey={m => m}
        getLabel={m => pad2(m)}
        ariaLabel="minuto"
        align="start"
        infinite
      />
    </>
  );
}

function DateRangeColumn({
  draft,
  setDraft,
  minDate,
  maxDate,
}: {
  draft: Date;
  setDraft: (d: Date) => void;
  minDate?: Date;
  maxDate?: Date;
}) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const lower = useMemo(
    () => startOfDay(minDate ?? addDays(today, -365)),
    [minDate, today],
  );
  const upper = useMemo(
    () => startOfDay(maxDate ?? addDays(today, 365)),
    [maxDate, today],
  );

  const days = useMemo(() => {
    const total = differenceInCalendarDays(upper, lower) + 1;
    return Array.from({ length: total }, (_, i) => addDays(lower, i));
  }, [lower, upper]);

  const draftDay = useMemo(() => startOfDay(draft), [draft]);

  return (
    <WheelPicker
      items={days}
      value={draftDay}
      onChange={d => {
        const next = new Date(d);
        next.setHours(getHours(draft), getMinutes(draft), 0, 0);
        setDraft(next);
      }}
      getKey={d => d.toISOString()}
      getLabel={d =>
        isSameDay(d, today)
          ? 'Hoje'
          : `${weekdayAbbr(d)}. ${format(d, "dd 'de' MMMM yyyy", { locale: ptBR })}`
      }
      ariaLabel="data"
      flex={3}
      align="end"
    />
  );
}

/** Helper to parse `HH:mm` into a Date (today at that time). */
export function parseTimeHHmm(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(s => parseInt(s, 10));
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

/** Helper to format a Date as `HH:mm`. */
export function formatTimeHHmm(d: Date): string {
  return `${pad2(getHours(d))}:${pad2(getMinutes(d))}`;
}

/** Helper to parse `yyyy-MM-dd` into a Date (local midnight). */
export function parseDateLocal(yyyymmdd: string): Date {
  const [y, m, day] = yyyymmdd.split('-').map(s => parseInt(s, 10));
  return new Date(y, (m || 1) - 1, day || 1);
}

/** Helper to format a Date as `yyyy-MM-dd`. */
export function formatDateLocal(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Helper to parse `yyyy-MM-ddTHH:mm` into a Date. */
export function parseDateTimeLocal(s: string): Date {
  return parseISO(s);
}

/** Helper to format a Date as `yyyy-MM-ddTHH:mm`. */
export function formatDateTimeLocal(d: Date): string {
  return `${formatDateLocal(d)}T${formatTimeHHmm(d)}`;
}

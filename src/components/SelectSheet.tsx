import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

export type SelectOption<T extends string> = {
  value: T;
  label: ReactNode;
  sublabel?: ReactNode;
};

type Props<T extends string> = {
  title: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  onClose: () => void;
};

export function SelectSheet<T extends string>({
  title,
  value,
  options,
  onChange,
  onClose,
}: Props<T>) {
  return (
    <>
      <div
        className="sheet-overlay sheet-overlay-nested"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="sheet is-nested"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="picker-sheet-title">{title}</p>
        <div className="select-sheet-list" role="listbox">
          {options.map(opt => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`select-sheet-item${selected ? ' is-selected' : ''}`}
                onClick={() => {
                  onChange(opt.value);
                  onClose();
                }}
              >
                <span className="select-sheet-item-text">
                  <span className="select-sheet-item-label">{opt.label}</span>
                  {opt.sublabel && (
                    <span className="select-sheet-item-sublabel">
                      {opt.sublabel}
                    </span>
                  )}
                </span>
                {selected && (
                  <span
                    className="select-sheet-item-check"
                    aria-hidden="true"
                  >
                    <Check size={16} strokeWidth={2.5} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

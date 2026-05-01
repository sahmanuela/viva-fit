import type { ReactNode } from 'react';

export type TabsOption<T extends string> = {
  value: T;
  label: ReactNode;
};

type Props<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: TabsOption<T>[];
  ariaLabel?: string;
  className?: string;
};

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: Props<T>) {
  const cls = ['tabs-list', className].filter(Boolean).join(' ');

  return (
    <div className={cls} role="tablist" aria-label={ariaLabel}>
      {options.map(opt => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            data-state={active ? 'active' : 'inactive'}
            className="tabs-trigger"
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const ITEM_HEIGHT = 40;
const VISIBLE_COUNT = 5;
const PAD_BLOCKS = Math.floor(VISIBLE_COUNT / 2);
const INFINITE_REPEAT = 21;
const INFINITE_MIDDLE = Math.floor(INFINITE_REPEAT / 2);
const INFINITE_EDGE_GUARD = 2;

type Props<T> = {
  items: T[];
  value: T;
  onChange: (next: T) => void;
  getKey: (item: T) => string | number;
  getLabel: (item: T) => string;
  ariaLabel?: string;
  flex?: number;
  align?: 'start' | 'center' | 'end';
  /** When true, items wrap around and the user can scroll forever in either direction. */
  infinite?: boolean;
};

export function WheelPicker<T>({
  items,
  value,
  onChange,
  getKey,
  getLabel,
  ariaLabel,
  flex = 1,
  align = 'center',
  infinite = false,
}: Props<T>) {
  const ref = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const initialMountRef = useRef(true);
  const valueKey = getKey(value);
  const selectedIndex = items.findIndex(i => getKey(i) === valueKey);

  const initialCenter = infinite
    ? INFINITE_MIDDLE * items.length + Math.max(0, selectedIndex)
    : Math.max(0, selectedIndex);
  const [centerVirtualIdx, setCenterVirtualIdx] =
    useState<number>(initialCenter);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || selectedIndex < 0) return;

    let target: number;
    if (!infinite) {
      target = selectedIndex;
    } else if (initialMountRef.current) {
      target = INFINITE_MIDDLE * items.length + selectedIndex;
      initialMountRef.current = false;
    } else {
      // Snap to the nearest virtual index that represents the current value.
      const currentVirtualIdx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const currentRep = Math.floor(currentVirtualIdx / items.length);
      const candidates = [
        currentRep * items.length + selectedIndex,
        (currentRep - 1) * items.length + selectedIndex,
        (currentRep + 1) * items.length + selectedIndex,
      ].filter(i => i >= 0 && i < INFINITE_REPEAT * items.length);
      if (candidates.length === 0) return;
      target = candidates.reduce((best, i) =>
        Math.abs(i - currentVirtualIdx) < Math.abs(best - currentVirtualIdx)
          ? i
          : best,
      );
    }

    if (Math.abs(el.scrollTop - target * ITEM_HEIGHT) > 1) {
      el.scrollTop = target * ITEM_HEIGHT;
    }
    setCenterVirtualIdx(target);
  }, [selectedIndex, infinite, items.length]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function handleScroll() {
    const el = ref.current;
    if (!el) return;

    // Edge guard for infinite mode: silently jump back to the middle band so
    // we never run out of items in either direction.
    if (infinite) {
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      if (
        idx < INFINITE_EDGE_GUARD * items.length ||
        idx > (INFINITE_REPEAT - INFINITE_EDGE_GUARD) * items.length
      ) {
        const offsetWithinRep =
          ((idx % items.length) + items.length) % items.length;
        const newIdx =
          INFINITE_MIDDLE * items.length + offsetWithinRep;
        el.scrollTop = newIdx * ITEM_HEIGHT;
      }
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      setCenterVirtualIdx(idx);
    });

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const actualIdx = infinite
        ? ((idx % items.length) + items.length) % items.length
        : Math.max(0, Math.min(items.length - 1, idx));
      const item = items[actualIdx];
      if (item != null && getKey(item) !== valueKey) {
        onChange(item);
      } else {
        const target = idx * ITEM_HEIGHT;
        if (Math.abs(el.scrollTop - target) > 1) {
          el.scrollTo({ top: target, behavior: 'smooth' });
        }
      }
    }, 120);
  }

  const repetitions = infinite ? INFINITE_REPEAT : 1;

  return (
    <div
      ref={ref}
      className={`wheel-picker wheel-picker-align-${align}`}
      role="listbox"
      aria-label={ariaLabel}
      onScroll={handleScroll}
      style={{
        flex,
        height: VISIBLE_COUNT * ITEM_HEIGHT,
      }}
    >
      <div
        aria-hidden
        style={{ height: PAD_BLOCKS * ITEM_HEIGHT, flexShrink: 0 }}
      />
      {Array.from({ length: repetitions }, (_, rep) =>
        items.map((item, idx) => {
          const virtualIdx = rep * items.length + idx;
          const isCentered = virtualIdx === centerVirtualIdx;
          return (
            <div
              key={`${rep}-${getKey(item)}`}
              className={`wheel-picker-item${isCentered ? ' is-selected' : ''}`}
              style={{ height: ITEM_HEIGHT }}
              aria-selected={isCentered}
              role="option"
            >
              {getLabel(item)}
            </div>
          );
        }),
      )}
      <div
        aria-hidden
        style={{ height: PAD_BLOCKS * ITEM_HEIGHT, flexShrink: 0 }}
      />
    </div>
  );
}

export const WHEEL_ITEM_HEIGHT = ITEM_HEIGHT;
export const WHEEL_VISIBLE_COUNT = VISIBLE_COUNT;

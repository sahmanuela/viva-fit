import {
  addMinutes,
  areIntervalsOverlapping,
  getDay,
  parseISO,
  set,
} from 'date-fns';
import type {
  Booking,
  OneOffBlock,
  TimeBlock,
  Trainer,
  Weekday,
  WeekSchedule,
} from '../types';

/**
 * Returns the future, confirmed bookings that would be invalidated by
 * the proposed recurring availability + one-off blocks of the trainer.
 * A booking is "invalidated" if it no longer fits inside any recurring
 * block of its weekday OR if it overlaps any one-off block.
 */
export function findCascadeCancellations(opts: {
  trainer: Trainer;
  bookings: Booking[];
  newRecurring: WeekSchedule;
  newOneOffBlocks: OneOffBlock[];
}): Booking[] {
  const { trainer, bookings, newRecurring, newOneOffBlocks } = opts;
  const now = new Date();

  return bookings.filter(b => {
    if (b.trainer_id !== trainer.id) return false;
    if (b.status !== 'confirmed') return false;
    const start = parseISO(b.start);
    if (start.getTime() <= now.getTime()) return false;
    const end = addMinutes(start, b.duration_minutes);
    const weekday = getDay(start) as Weekday;

    const recurringBlocks = newRecurring[weekday] ?? [];
    const fitsRecurring = recurringBlocks.some(blk => {
      const [sh, sm] = blk.start.split(':').map(Number);
      const [eh, em] = blk.end.split(':').map(Number);
      const blkStart = set(start, {
        hours: sh,
        minutes: sm,
        seconds: 0,
        milliseconds: 0,
      });
      const blkEnd = set(start, {
        hours: eh,
        minutes: em,
        seconds: 0,
        milliseconds: 0,
      });
      return (
        start.getTime() >= blkStart.getTime() &&
        end.getTime() <= blkEnd.getTime()
      );
    });
    if (!fitsRecurring) return true;

    const blockedByOneOff = newOneOffBlocks.some(blk => {
      const bs = parseISO(blk.start);
      const be = parseISO(blk.end);
      return areIntervalsOverlapping(
        { start, end },
        { start: bs, end: be },
      );
    });
    return blockedByOneOff;
  });
}

/**
 * Checks a single weekday's worth of time-blocks (HH:mm strings) against
 * studio operating hours of that weekday. Returns null if valid, or a
 * pt-BR error message describing the first violation.
 */
export function validateDayBlocks(
  blocks: TimeBlock[],
  studioBlocks?: TimeBlock[],
): string | null {
  for (const b of blocks) {
    if (!b.start || !b.end) return 'Preencha início e fim de cada bloco.';
    if (b.start >= b.end) {
      return 'Horário de início precisa ser antes do fim.';
    }
  }

  const sorted = [...blocks].sort((a, b) => a.start.localeCompare(b.start));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) {
      return 'Blocos do mesmo dia não podem se sobrepor.';
    }
  }

  if (studioBlocks !== undefined) {
    if (sorted.length > 0 && studioBlocks.length === 0) {
      return 'O estúdio está fechado neste dia.';
    }
    for (const b of sorted) {
      const fits = studioBlocks.some(
        sb => b.start >= sb.start && b.end <= sb.end,
      );
      if (!fits) {
        return 'Fora do horário de funcionamento do estúdio.';
      }
    }
  }
  return null;
}

export function validateOneOffBlock(input: {
  start: string;
  end: string;
}): string | null {
  if (!input.start || !input.end) return 'Preencha início e fim.';
  const s = parseISO(input.start);
  const e = parseISO(input.end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return 'Datas inválidas.';
  }
  if (s.getTime() >= e.getTime()) {
    return 'Início precisa ser antes do fim.';
  }
  if (s.getTime() < Date.now()) {
    return 'O bloqueio precisa começar no futuro.';
  }
  return null;
}

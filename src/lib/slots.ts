import {
  addDays,
  addMinutes,
  areIntervalsOverlapping,
  getDay,
  isAfter,
  parseISO,
  set,
  startOfDay,
} from 'date-fns';
import type {
  Booking,
  Student,
  StudioConfig,
  Trainer,
  Weekday,
} from '../types';

export type Slot = {
  trainer_id: string;
  trainer_name: string;
  start: string;
  end: string;
  duration_minutes: number;
  remaining_capacity: number;
  total_capacity: number;
};

type Args = {
  trainers: Trainer[];
  bookings: Booking[];
  studio: StudioConfig;
  student: Student;
  daysAhead?: number;
  excludeBookingId?: string;
  onlyTrainerId?: string | null;
};

/**
 * Generates the bookable slots a student can see, applying §7.7 rules:
 *   - within trainer recurring availability
 *   - intersected with studio operating hours (implicit, via trainer recurring)
 *   - minus trainer one-off blocks
 *   - minus capacity-full slots
 *   - minus slots that conflict with the student's other confirmed bookings
 *   - minus past slots
 *   - minus slots beyond the student's plan validity window
 */
export function generateSlots({
  trainers,
  bookings,
  studio,
  student,
  daysAhead = 14,
  excludeBookingId,
  onlyTrainerId,
}: Args): Slot[] {
  if (student.status !== 'active') return [];
  const cycle = student.plan_cycles.find(
    c => c.id === student.current_plan_cycle_id,
  );
  if (!cycle) return [];

  const now = new Date();
  const planEnd = parseISO(cycle.end_date);
  const studentBookings = bookings.filter(
    b =>
      b.student_id === student.id &&
      b.status === 'confirmed' &&
      b.id !== excludeBookingId,
  );

  const slots: Slot[] = [];

  for (let offset = 0; offset < daysAhead; offset++) {
    const day = addDays(startOfDay(now), offset);
    if (isAfter(day, planEnd)) break;

    const weekday = getDay(day) as Weekday;
    const studioBlocks = studio.operating_hours[weekday] ?? [];
    if (studioBlocks.length === 0) continue;

    for (const trainer of trainers) {
      if (!trainer.active) continue;
      if (onlyTrainerId && trainer.id !== onlyTrainerId) continue;

      const recurring = trainer.recurring_availability[weekday] ?? [];
      if (recurring.length === 0) continue;

      for (const block of recurring) {
        const [sh, sm] = block.start.split(':').map(Number);
        const [eh, em] = block.end.split(':').map(Number);
        const blockStart = set(day, {
          hours: sh,
          minutes: sm,
          seconds: 0,
          milliseconds: 0,
        });
        const blockEnd = set(day, {
          hours: eh,
          minutes: em,
          seconds: 0,
          milliseconds: 0,
        });

        let cursor = blockStart;
        let safety = 0;
        while (safety++ < 200) {
          const slotEnd = addMinutes(cursor, studio.session_duration_minutes);
          if (slotEnd.getTime() > blockEnd.getTime()) break;

          // Past slot
          if (cursor.getTime() <= now.getTime()) {
            cursor = slotEnd;
            continue;
          }
          // Beyond plan validity
          if (cursor.getTime() > planEnd.getTime()) {
            cursor = slotEnd;
            continue;
          }

          // Trainer one-off block overlap
          const blocked = trainer.one_off_blocks.some(blk => {
            const bs = parseISO(blk.start);
            const be = parseISO(blk.end);
            return areIntervalsOverlapping(
              { start: cursor, end: slotEnd },
              { start: bs, end: be },
            );
          });
          if (blocked) {
            cursor = slotEnd;
            continue;
          }

          // Capacity
          const slotIso = cursor.toISOString();
          const enrolled = bookings.filter(
            b =>
              b.trainer_id === trainer.id &&
              b.status === 'confirmed' &&
              b.start === slotIso &&
              b.id !== excludeBookingId,
          ).length;
          if (enrolled >= trainer.capacity) {
            cursor = slotEnd;
            continue;
          }

          // Time conflict for student
          const conflict = studentBookings.some(b => {
            const bs = parseISO(b.start);
            const be = addMinutes(bs, b.duration_minutes);
            return areIntervalsOverlapping(
              { start: cursor, end: slotEnd },
              { start: bs, end: be },
            );
          });
          if (conflict) {
            cursor = slotEnd;
            continue;
          }

          slots.push({
            trainer_id: trainer.id,
            trainer_name: trainer.name,
            start: slotIso,
            end: slotEnd.toISOString(),
            duration_minutes: studio.session_duration_minutes,
            remaining_capacity: trainer.capacity - enrolled,
            total_capacity: trainer.capacity,
          });

          cursor = slotEnd;
        }
      }
    }
  }

  return slots.sort((a, b) => a.start.localeCompare(b.start));
}

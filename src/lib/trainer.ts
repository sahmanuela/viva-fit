import {
  endOfMonth,
  endOfWeek,
  formatISO,
  isSameDay,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import type { Booking, Student, Trainer } from '../types';

export type EnrolledStudent = {
  booking_id: string;
  student_id: string;
  student_name: string;
  student_phone: string;
  student_email: string;
};

export type TrainerSessionStatus = 'upcoming' | 'completed' | 'cancelled';

export type TrainerSession = {
  trainer_id: string;
  start: string;
  duration_minutes: number;
  capacity: number;
  modality: string;
  enrolled: EnrolledStudent[];
  status: TrainerSessionStatus;
};

function toEnrolled(b: Booking, students: Student[]): EnrolledStudent {
  const s = students.find(st => st.id === b.student_id);
  return {
    booking_id: b.id,
    student_id: b.student_id,
    student_name: s?.name ?? '—',
    student_phone: s?.phone ?? '',
    student_email: s?.email ?? '',
  };
}

/**
 * Aggregates bookings into sessions for a given trainer in a date range.
 * A "session" is the union of bookings that share (trainer_id, start).
 *
 * Status:
 *  - upcoming: start >= now and has confirmed bookings
 *  - completed: start < now and has non-cancelled bookings (or any completed)
 *  - cancelled: all bookings cancelled and at least one cancelled by trainer
 *
 * Sessions where every booking was cancelled individually by students
 * (no trainer cascade) are excluded — the slot is effectively empty.
 */
export function getTrainerSessions(opts: {
  trainer: Trainer;
  bookings: Booking[];
  students: Student[];
  from: Date;
  to: Date; // exclusive upper bound
  now?: Date;
}): TrainerSession[] {
  const { trainer, bookings, students, from, to } = opts;
  const now = opts.now ?? new Date();
  const groups = new Map<string, Booking[]>();

  for (const b of bookings) {
    if (b.trainer_id !== trainer.id) continue;
    const startDate = parseISO(b.start);
    if (startDate.getTime() < from.getTime()) continue;
    if (startDate.getTime() >= to.getTime()) continue;

    const arr = groups.get(b.start) ?? [];
    arr.push(b);
    groups.set(b.start, arr);
  }

  const sessions: TrainerSession[] = [];
  for (const [start, group] of groups) {
    const active = group.filter(b => b.status !== 'cancelled');
    const startDate = parseISO(start);
    const sample = group[0];
    const endTime = startDate.getTime() + sample.duration_minutes * 60_000;
    const isPast = endTime <= now.getTime();

    let status: TrainerSessionStatus;
    let enrolledBookings: Booking[];

    if (active.length === 0) {
      // All cancelled — only show if the trainer initiated the cancellation
      const trainerCancelled = group.some(
        b => b.cancellation?.initiated_by === 'trainer',
      );
      if (!trainerCancelled) continue;
      status = 'cancelled';
      enrolledBookings = group;
    } else if (active.some(b => b.status === 'completed') || isPast) {
      status = 'completed';
      enrolledBookings = active;
    } else {
      status = 'upcoming';
      enrolledBookings = active;
    }

    sessions.push({
      trainer_id: trainer.id,
      start,
      duration_minutes: sample.duration_minutes,
      capacity: trainer.capacity,
      modality: trainer.modality,
      enrolled: enrolledBookings.map(b => toEnrolled(b, students)),
      status,
    });
  }

  return sessions.sort((a, b) => a.start.localeCompare(b.start));
}

export function todayBounds(now = new Date()): [Date, Date] {
  const start = startOfDay(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start, end];
}

export function nextSevenDaysBounds(now = new Date()): [Date, Date] {
  const start = startOfDay(now);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return [start, end];
}

export function monthCalendarBounds(viewMonth: Date): [Date, Date] {
  // Includes leading/trailing days from adjacent months for a full grid
  const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 0 });
  // Make `end` exclusive (start of the next day)
  const exclusiveEnd = new Date(end);
  exclusiveEnd.setDate(exclusiveEnd.getDate() + 1);
  return [start, exclusiveEnd];
}

/**
 * Returns a Map keyed by yyyy-MM-dd, with the count of sessions per day.
 */
export function countSessionsByDay(
  sessions: TrainerSession[],
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    const dayKey = formatISO(parseISO(s.start), { representation: 'date' });
    counts.set(dayKey, (counts.get(dayKey) ?? 0) + 1);
  }
  return counts;
}

export function sessionsForDay(
  sessions: TrainerSession[],
  day: Date,
): TrainerSession[] {
  return sessions.filter(s => isSameDay(parseISO(s.start), day));
}

export function isWithinInclusive(
  date: Date,
  start: Date,
  exclusiveEnd: Date,
): boolean {
  const endInclusive = new Date(exclusiveEnd);
  endInclusive.setMilliseconds(endInclusive.getMilliseconds() - 1);
  return isWithinInterval(date, { start, end: endInclusive });
}

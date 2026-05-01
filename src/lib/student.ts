import { differenceInCalendarDays, isAfter, parseISO } from 'date-fns';
import type { Booking, PlanCycle, Student } from '../types';

export function getCurrentCycle(student: Student): PlanCycle | null {
  if (!student.current_plan_cycle_id) return null;
  return (
    student.plan_cycles.find(c => c.id === student.current_plan_cycle_id) ??
    null
  );
}

export function daysUntilCycleEnd(
  cycle: PlanCycle,
  ref: Date = new Date(),
): number {
  return differenceInCalendarDays(parseISO(cycle.end_date), ref);
}

export function isUnlimitedCycle(cycle: PlanCycle): boolean {
  return cycle.credits_remaining === null;
}

export function getUpcomingBookings(
  bookings: Booking[],
  studentId: string,
  ref: Date = new Date(),
): Booking[] {
  return bookings
    .filter(
      b =>
        b.student_id === studentId &&
        b.status === 'confirmed' &&
        isAfter(parseISO(b.start), ref),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function getPastOrCancelledBookings(
  bookings: Booking[],
  studentId: string,
  ref: Date = new Date(),
): Booking[] {
  return bookings
    .filter(b => b.student_id === studentId)
    .filter(b => {
      if (b.status === 'completed' || b.status === 'cancelled') return true;
      // confirmed-but-past (treated as past for display)
      return !isAfter(parseISO(b.start), ref);
    })
    .sort((a, b) => b.start.localeCompare(a.start));
}

export type CreditEvent = {
  id: string;
  timestamp: string;
  delta: number | null; // null when unlimited / informational
  label: string;
  detail?: string;
};

/**
 * Derives a human-readable credit movement log for a student,
 * combining audit_log entries (plan assignments, renewals, manual
 * adjustments) with implicit movements from bookings (debit on
 * confirmed/completed; refund on cancellations with credit_returned).
 */
export function deriveCreditEvents(
  student: Student,
  bookings: Booking[],
): CreditEvent[] {
  const events: CreditEvent[] = [];

  // Audit-log derived events
  for (const a of student.audit_log) {
    if (a.type === 'plan_assigned' || a.type === 'plan_renewed') {
      const cycle = student.plan_cycles.find(
        c => c.start_date.startsWith(a.timestamp.slice(0, 10)),
      );
      const credits = cycle?.plan_snapshot.credits ?? null;
      events.push({
        id: a.id,
        timestamp: a.timestamp,
        delta: credits,
        label:
          a.type === 'plan_assigned'
            ? `Plano atribuído · ${cycle?.plan_snapshot.name ?? ''}`
            : `Plano renovado · ${cycle?.plan_snapshot.name ?? ''}`,
        detail: a.note,
      });
    } else if (a.type === 'credit_adjustment' && a.delta !== undefined) {
      events.push({
        id: a.id,
        timestamp: a.timestamp,
        delta: a.delta,
        label: 'Ajuste de créditos',
        detail: a.note ? `${a.actor} · ${a.note}` : a.actor,
      });
    }
  }

  // Booking-derived events
  for (const b of bookings) {
    if (b.student_id !== student.id) continue;
    // Skip events for unlimited cycle bookings (no debit happens)
    const cycle = student.plan_cycles.find(
      c => c.id === b.plan_cycle_id_at_booking,
    );
    if (cycle && cycle.plan_snapshot.credits === null) continue;

    if (b.status === 'confirmed' || b.status === 'completed') {
      events.push({
        id: `${b.id}_debit`,
        timestamp: b.start, // approximation; we don't store booking-creation time
        delta: -1,
        label: 'Sessão agendada',
        detail: undefined,
      });
    }
    if (b.status === 'cancelled' && b.cancellation?.credit_returned) {
      events.push({
        id: `${b.id}_refund`,
        timestamp: b.cancellation.timestamp,
        delta: 1,
        label:
          b.cancellation.initiated_by === 'trainer'
            ? 'Crédito devolvido · sessão cancelada pela trainer'
            : 'Crédito devolvido · cancelamento fora da janela',
      });
    }
    if (b.status === 'cancelled' && !b.cancellation?.credit_returned) {
      events.push({
        id: `${b.id}_forfeit`,
        timestamp: b.cancellation?.timestamp ?? b.start,
        delta: 0, // no balance change but worth showing
        label: 'Cancelamento em cima da hora',
        detail: 'Crédito não devolvido',
      });
    }
  }

  return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

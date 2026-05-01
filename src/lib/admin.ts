import { addDays, isBefore, parseISO } from 'date-fns';
import type { PlanCycle, Student, StudentStatus } from '../types';
import { getEffectiveCreditsRemaining } from './cycles';

export type StudentFilter =
  | 'all'
  | StudentStatus
  | 'low_credits'
  | 'expired_credits';

export function filterStudents(
  students: Student[],
  filter: StudentFilter,
  query: string,
): Student[] {
  const q = query.trim().toLowerCase();
  return students
    .filter(s => {
      if (filter === 'all') return true;
      if (filter === 'low_credits') {
        if (s.status !== 'active') return false;
        const cycle = s.plan_cycles.find(
          c => c.id === s.current_plan_cycle_id,
        );
        if (!cycle) return false;
        const effective = getEffectiveCreditsRemaining(cycle);
        if (effective === null) return false;
        return effective <= 2;
      }
      if (filter === 'expired_credits') {
        return s.plan_cycles.some(
          c =>
            (c.status === 'closed' || c.status === 'expired') &&
            c.credits_remaining !== null &&
            c.credits_remaining > 0,
        );
      }
      return s.status === filter;
    })
    .filter(s => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type ExpiredCycleEntry = {
  student: Student;
  cycle: PlanCycle;
};

/**
 * Returns plan cycles that have unused credits but are no longer active —
 * either explicitly closed (renewed) or expired by date.
 */
export function getExpiredCycles(students: Student[]): ExpiredCycleEntry[] {
  const out: ExpiredCycleEntry[] = [];
  for (const student of students) {
    for (const cycle of student.plan_cycles) {
      if (cycle.status !== 'closed' && cycle.status !== 'expired') continue;
      if (cycle.credits_remaining === null) continue;
      if (cycle.credits_remaining <= 0) continue;
      out.push({ student, cycle });
    }
  }
  return out.sort((a, b) =>
    b.cycle.end_date.localeCompare(a.cycle.end_date),
  );
}

/**
 * Active students who need attention this week — either credits running low
 * (≤ 2 effective) or current plan cycle ending within 7 days.
 */
export function getRenewalSoonStudents(
  students: Student[],
  now: Date = new Date(),
): Student[] {
  const horizon = addDays(now, 7);
  return students
    .filter(s => s.status === 'active')
    .filter(s => {
      const cycle = s.plan_cycles.find(c => c.id === s.current_plan_cycle_id);
      if (!cycle) return false;
      const effective = getEffectiveCreditsRemaining(cycle, now);
      const lowCredits = effective !== null && effective <= 2;
      const endDate = parseISO(cycle.end_date);
      const expiringSoon =
        isBefore(endDate, horizon) && !isBefore(endDate, now);
      return lowCredits || expiringSoon;
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const ADMIN_ACTOR = 'Manuela Fonseca';

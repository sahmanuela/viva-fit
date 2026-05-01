import { formatISO, isSameMonth, parseISO, startOfMonth } from 'date-fns';
import type { PlanCycle, Student } from '../types';

/** Threshold (in days) above which a plan is treated as long-lived and gets
 *  a monthly reset. Plans up to this duration count credits across the entire
 *  cycle (no reset). 31 covers monthly plans without false-positives. */
export const MONTHLY_RESET_THRESHOLD_DAYS = 31;

export function hasMonthlyReset(cycle: PlanCycle): boolean {
  return (
    typeof cycle.monthly_window_start === 'string' &&
    cycle.plan_snapshot.credits !== null
  );
}

/** True when the underlying plan duration is long enough to warrant a
 *  monthly reset (e.g., annual). Used at cycle-creation time. */
export function planNeedsMonthlyReset(durationDays: number): boolean {
  return durationDays > MONTHLY_RESET_THRESHOLD_DAYS;
}

function startOfMonthIso(date: Date): string {
  return formatISO(startOfMonth(date), { representation: 'date' });
}

/** Returns the credits that should be shown/used now, considering monthly
 *  reset. Pure: does NOT mutate the cycle. */
export function getEffectiveCreditsRemaining(
  cycle: PlanCycle,
  ref: Date = new Date(),
): number | null {
  if (cycle.credits_remaining === null) return null;
  if (!hasMonthlyReset(cycle)) return cycle.credits_remaining;
  const windowStart = parseISO(cycle.monthly_window_start as string);
  if (isSameMonth(ref, windowStart)) return cycle.credits_remaining;
  // New calendar month → credits reset to the monthly allotment.
  return cycle.plan_snapshot.credits;
}

/** Returns a cycle with its monthly window advanced to the current calendar
 *  month if needed. Used at write time to materialize the reset. */
export function withMonthlyAdvance(
  cycle: PlanCycle,
  ref: Date = new Date(),
): PlanCycle {
  if (!hasMonthlyReset(cycle)) return cycle;
  const windowStart = parseISO(cycle.monthly_window_start as string);
  if (isSameMonth(ref, windowStart)) return cycle;
  return {
    ...cycle,
    monthly_window_start: startOfMonthIso(ref),
    credits_remaining: cycle.plan_snapshot.credits,
  };
}

/** Maps `withMonthlyAdvance` over every cycle of a list of students. */
export function advanceStudentMonthlyWindows(
  students: Student[],
  ref: Date = new Date(),
): Student[] {
  let changed = false;
  const next = students.map(s => {
    let cycleChanged = false;
    const newCycles = s.plan_cycles.map(c => {
      const advanced = withMonthlyAdvance(c, ref);
      if (advanced !== c) {
        cycleChanged = true;
        changed = true;
      }
      return advanced;
    });
    return cycleChanged ? { ...s, plan_cycles: newCycles } : s;
  });
  return changed ? next : students;
}

export function monthlyAllotment(cycle: PlanCycle): number | null {
  return cycle.plan_snapshot.credits;
}

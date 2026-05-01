import {
  addDays,
  addMinutes,
  areIntervalsOverlapping,
  differenceInHours,
  formatISO,
  parseISO,
  startOfMonth,
} from 'date-fns';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uid } from '../lib/id';
import { findCascadeCancellations } from '../lib/availability';
import {
  advanceStudentMonthlyWindows,
  planNeedsMonthlyReset,
} from '../lib/cycles';
import type {
  AuditEntry,
  Booking,
  Notification,
  OneOffBlock,
  PaymentRecord,
  Plan,
  PlanCycle,
  Session,
  Student,
  StudioConfig,
  Trainer,
  WeekSchedule,
} from '../types';
import { generateSeed } from '../data/seed';

type State = {
  studio: StudioConfig;
  trainers: Trainer[];
  plans: Plan[];
  students: Student[];
  bookings: Booking[];
  notifications: Notification[];
  session: Session;
  /** Bumped by resetToSeed so consumers can re-derive memoized values if needed. */
  seed_revision: number;
};

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: BookingFailureReason };

export type BookingFailureReason =
  | 'student_not_found'
  | 'trainer_not_found'
  | 'student_inactive'
  | 'no_active_cycle'
  | 'past_plan_validity'
  | 'capacity_full'
  | 'time_conflict'
  | 'no_credits';

type Actions = {
  setSession: (session: Session) => void;
  logout: () => void;
  resetToSeed: () => void;

  createBooking: (input: {
    student_id: string;
    trainer_id: string;
    start: string;
  }) => CreateBookingResult;

  cancelBooking: (input: {
    booking_id: string;
    initiated_by: 'student' | 'trainer' | 'admin';
  }) => boolean;

  rescheduleBooking: (input: {
    booking_id: string;
    new_trainer_id: string;
    new_start: string;
  }) => CreateBookingResult;

  setStudentPref: (
    student_id: string,
    pref: Partial<Student['preferences']>,
  ) => void;

  /** Updates a trainer's recurring availability and cascade-cancels any
   *  future confirmed bookings that no longer fit. Returns the number of
   *  bookings that were cancelled. */
  updateTrainerRecurring: (
    trainer_id: string,
    recurring: WeekSchedule,
  ) => number;

  /** Adds a one-off block to a trainer's calendar; cascade-cancels affected
   *  bookings and returns the number cancelled. */
  addTrainerOneOffBlock: (
    trainer_id: string,
    block: { start: string; end: string; reason?: string },
  ) => number;

  removeTrainerOneOffBlock: (trainer_id: string, block_id: string) => void;

  updateStudioConfig: (patch: Partial<StudioConfig>) => void;

  createPlan: (input: Omit<Plan, 'id' | 'active'>) => Plan;
  updatePlan: (id: string, patch: Partial<Omit<Plan, 'id'>>) => void;
  togglePlanActive: (id: string) => void;

  createTrainer: (input: {
    name: string;
    email: string;
    phone: string;
    bio?: string;
    modality?: string;
    capacity: number;
    photo_url?: string;
  }) => Trainer | null;
  updateTrainer: (
    id: string,
    patch: Partial<Omit<Trainer, 'id'>>,
  ) => boolean;
  toggleTrainerActive: (id: string) => void;

  createStudent: (input: {
    name: string;
    email: string;
    phone: string;
  }) => Student | null;
  updateStudentInfo: (
    id: string,
    patch: { name?: string; email?: string; phone?: string },
  ) => boolean;
  /** Closes any active/pending cycle and starts a fresh one with the given plan.
   *  If `payment` is provided, the student becomes active immediately;
   *  otherwise the cycle stays in `pending_payment`. */
  assignPlanToStudent: (input: {
    student_id: string;
    plan_id: string;
    payment: PaymentRecord | null;
    actor: string;
  }) => boolean;
  confirmPendingPayment: (input: {
    student_id: string;
    payment: PaymentRecord;
    actor: string;
  }) => boolean;
  adjustStudentCredits: (input: {
    student_id: string;
    delta: number;
    note: string;
    actor: string;
  }) => boolean;
  deactivateStudent: (input: { student_id: string; actor: string }) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (recipient_id: string) => void;
};

/**
 * Pure helper: applies a trainer update along with cascade cancellations,
 * credit refunds and notifications. Returns the patches to merge into state.
 */
function buildAvailabilityPatch(
  state: State,
  opts: {
    trainer_id: string;
    cancellations: Booking[];
    updateTrainer: (t: Trainer) => Trainer;
  },
): Partial<State> {
  const now = new Date();
  const newTrainers = state.trainers.map(t =>
    t.id === opts.trainer_id ? opts.updateTrainer(t) : t,
  );

  const cancelledIds = new Set(opts.cancellations.map(b => b.id));
  const newBookings = state.bookings.map(b =>
    cancelledIds.has(b.id)
      ? {
          ...b,
          status: 'cancelled' as const,
          cancellation: {
            timestamp: now.toISOString(),
            initiated_by: 'trainer' as const,
            within_window: false,
            credit_returned: true,
          },
        }
      : b,
  );

  // Refund credits per affected student/cycle
  let newStudents = state.students;
  for (const cb of opts.cancellations) {
    if (!cb.plan_cycle_id_at_booking) continue;
    newStudents = newStudents.map(s => {
      if (s.id !== cb.student_id) return s;
      const newCycles = s.plan_cycles.map(c => {
        if (c.id !== cb.plan_cycle_id_at_booking) return c;
        if (c.credits_remaining === null) return c;
        return { ...c, credits_remaining: c.credits_remaining + 1 };
      });
      return { ...s, plan_cycles: newCycles };
    });
  }

  const newNotifs: Notification[] = opts.cancellations.map(cb => ({
    id: uid('notif'),
    recipient_id: cb.student_id,
    recipient_role: 'student' as const,
    timestamp: now.toISOString(),
    type: 'cascade_cancelled' as const,
    title: 'Sessão cancelada pela trainer',
    body: 'Sua sessão foi cancelada e o crédito foi devolvido.',
    read: false,
  }));

  return {
    trainers: newTrainers,
    bookings: newBookings,
    students: newStudents,
    notifications: [...state.notifications, ...newNotifs],
  };
}

export type Store = State & Actions;

const initialState = (): State => ({
  ...generateSeed(),
  session: { current_user_id: null, current_role: null },
  seed_revision: 1,
});

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialState(),

      setSession: session => set({ session }),

      logout: () =>
        set({ session: { current_user_id: null, current_role: null } }),

      resetToSeed: () =>
        set({
          ...generateSeed(),
          session: get().session,
          seed_revision: get().seed_revision + 1,
        }),

      createBooking: ({ student_id, trainer_id, start }) => {
        const state = get();
        // Materialize any pending monthly reset before evaluating credits,
        // so annual plans grant a fresh allotment when the month rolls over.
        const advancedStudents = advanceStudentMonthlyWindows(
          state.students,
          new Date(),
        );
        const student = advancedStudents.find(s => s.id === student_id);
        if (!student) return { ok: false, reason: 'student_not_found' };
        const trainer = state.trainers.find(t => t.id === trainer_id);
        if (!trainer) return { ok: false, reason: 'trainer_not_found' };
        if (student.status !== 'active')
          return { ok: false, reason: 'student_inactive' };

        const cycle = student.plan_cycles.find(
          c => c.id === student.current_plan_cycle_id,
        );
        if (!cycle) return { ok: false, reason: 'no_active_cycle' };

        const slotStart = parseISO(start);
        const slotEnd = addMinutes(
          slotStart,
          state.studio.session_duration_minutes,
        );
        const planEnd = parseISO(cycle.end_date);
        if (slotStart.getTime() > planEnd.getTime())
          return { ok: false, reason: 'past_plan_validity' };

        const enrolled = state.bookings.filter(
          b =>
            b.trainer_id === trainer_id &&
            b.status === 'confirmed' &&
            b.start === start,
        ).length;
        if (enrolled >= trainer.capacity)
          return { ok: false, reason: 'capacity_full' };

        const conflict = state.bookings.some(b => {
          if (b.student_id !== student_id || b.status !== 'confirmed')
            return false;
          const bs = parseISO(b.start);
          const be = addMinutes(bs, b.duration_minutes);
          return areIntervalsOverlapping(
            { start: slotStart, end: slotEnd },
            { start: bs, end: be },
          );
        });
        if (conflict) return { ok: false, reason: 'time_conflict' };

        if (
          cycle.credits_remaining !== null &&
          cycle.credits_remaining <= 0
        ) {
          return { ok: false, reason: 'no_credits' };
        }

        const booking: Booking = {
          id: uid('book'),
          student_id,
          trainer_id,
          start,
          duration_minutes: state.studio.session_duration_minutes,
          status: 'confirmed',
          cancellation: null,
          cancellation_window_hours_at_booking:
            state.studio.cancellation_window_hours,
          plan_cycle_id_at_booking: cycle.id,
        };

        const newStudents = advancedStudents.map(s => {
          if (s.id !== student_id) return s;
          const newCycles = s.plan_cycles.map(c => {
            if (c.id !== cycle.id) return c;
            if (c.credits_remaining === null) return c;
            return { ...c, credits_remaining: c.credits_remaining - 1 };
          });
          return { ...s, plan_cycles: newCycles };
        });

        const notif: Notification = {
          id: uid('notif'),
          recipient_id: student_id,
          recipient_role: 'student',
          timestamp: new Date().toISOString(),
          type: 'booking_confirmed',
          title: 'Sessão confirmada',
          body: `Com ${trainer.name}.`,
          read: false,
        };

        set({
          bookings: [...state.bookings, booking],
          students: newStudents,
          notifications: [...state.notifications, notif],
        });

        return { ok: true, booking };
      },

      cancelBooking: ({ booking_id, initiated_by }) => {
        const state = get();
        // Advance monthly windows so a refund lands in the right window.
        const advancedStudents = advanceStudentMonthlyWindows(
          state.students,
          new Date(),
        );
        const booking = state.bookings.find(b => b.id === booking_id);
        if (!booking || booking.status !== 'confirmed') return false;

        const now = new Date();
        const slotStart = parseISO(booking.start);
        const hoursBefore = differenceInHours(slotStart, now);
        const window = booking.cancellation_window_hours_at_booking;
        const withinWindow = hoursBefore < window;

        // Trainer/admin cancellations always refund. Student cancellations
        // refund only when outside the cancellation window (§7.7).
        const creditReturned = initiated_by !== 'student' || !withinWindow;

        const newBookings = state.bookings.map(b =>
          b.id === booking_id
            ? {
                ...b,
                status: 'cancelled' as const,
                cancellation: {
                  timestamp: now.toISOString(),
                  initiated_by,
                  within_window: withinWindow,
                  credit_returned: creditReturned,
                },
              }
            : b,
        );

        let newStudents = advancedStudents;
        if (creditReturned && booking.plan_cycle_id_at_booking) {
          newStudents = advancedStudents.map(s => {
            if (s.id !== booking.student_id) return s;
            const newCycles = s.plan_cycles.map(c => {
              if (c.id !== booking.plan_cycle_id_at_booking) return c;
              if (c.credits_remaining === null) return c;
              return { ...c, credits_remaining: c.credits_remaining + 1 };
            });
            return { ...s, plan_cycles: newCycles };
          });
        }

        const notif: Notification = {
          id: uid('notif'),
          recipient_id: booking.student_id,
          recipient_role: 'student',
          timestamp: now.toISOString(),
          type:
            initiated_by === 'trainer' ? 'cascade_cancelled' : 'booking_cancelled',
          title:
            initiated_by === 'trainer'
              ? 'Sessão cancelada pela trainer'
              : 'Sessão cancelada',
          body: creditReturned
            ? 'Crédito devolvido ao seu plano.'
            : `Cancelamento dentro da janela de ${window}h — crédito não devolvido.`,
          read: false,
        };

        set({
          bookings: newBookings,
          students: newStudents,
          notifications: [...state.notifications, notif],
        });

        return true;
      },

      rescheduleBooking: ({ booking_id, new_trainer_id, new_start }) => {
        const state = get();
        // Materialize monthly reset before evaluating credits.
        const advancedStudents = advanceStudentMonthlyWindows(
          state.students,
          new Date(),
        );
        const oldBooking = state.bookings.find(b => b.id === booking_id);
        if (!oldBooking || oldBooking.status !== 'confirmed') {
          return { ok: false, reason: 'student_not_found' };
        }
        const student = advancedStudents.find(s => s.id === oldBooking.student_id);
        if (!student) return { ok: false, reason: 'student_not_found' };
        if (student.status !== 'active')
          return { ok: false, reason: 'student_inactive' };
        const newTrainer = state.trainers.find(t => t.id === new_trainer_id);
        if (!newTrainer) return { ok: false, reason: 'trainer_not_found' };

        const cycle = student.plan_cycles.find(
          c => c.id === student.current_plan_cycle_id,
        );
        if (!cycle) return { ok: false, reason: 'no_active_cycle' };

        const now = new Date();
        const newStart = parseISO(new_start);
        const newEnd = addMinutes(newStart, state.studio.session_duration_minutes);
        const planEnd = parseISO(cycle.end_date);
        if (newStart.getTime() > planEnd.getTime())
          return { ok: false, reason: 'past_plan_validity' };

        const enrolled = state.bookings.filter(
          b =>
            b.trainer_id === new_trainer_id &&
            b.status === 'confirmed' &&
            b.start === new_start &&
            b.id !== booking_id,
        ).length;
        if (enrolled >= newTrainer.capacity)
          return { ok: false, reason: 'capacity_full' };

        const conflict = state.bookings.some(b => {
          if (
            b.student_id !== student.id ||
            b.status !== 'confirmed' ||
            b.id === booking_id
          )
            return false;
          const bs = parseISO(b.start);
          const be = addMinutes(bs, b.duration_minutes);
          return areIntervalsOverlapping(
            { start: newStart, end: newEnd },
            { start: bs, end: be },
          );
        });
        if (conflict) return { ok: false, reason: 'time_conflict' };

        const oldStart = parseISO(oldBooking.start);
        const window = oldBooking.cancellation_window_hours_at_booking;
        const withinWindow = differenceInHours(oldStart, now) < window;
        const oldRefund = !withinWindow; // student-initiated reschedule

        // Effective balance for credit-based plans:
        //   current + (refund from old cancel) - 1 (new debit) >= 0
        if (cycle.credits_remaining !== null) {
          const effective =
            cycle.credits_remaining + (oldRefund ? 1 : 0) - 1;
          if (effective < 0) return { ok: false, reason: 'no_credits' };
        }

        const newBooking: Booking = {
          id: uid('book'),
          student_id: student.id,
          trainer_id: new_trainer_id,
          start: new_start,
          duration_minutes: state.studio.session_duration_minutes,
          status: 'confirmed',
          cancellation: null,
          cancellation_window_hours_at_booking:
            state.studio.cancellation_window_hours,
          plan_cycle_id_at_booking: cycle.id,
        };

        const updatedOld: Booking = {
          ...oldBooking,
          status: 'cancelled',
          cancellation: {
            timestamp: now.toISOString(),
            initiated_by: 'student',
            within_window: withinWindow,
            credit_returned: oldRefund,
          },
        };

        const newBookings = state.bookings
          .map(b => (b.id === booking_id ? updatedOld : b))
          .concat([newBooking]);

        let newStudents = advancedStudents;
        if (cycle.credits_remaining !== null) {
          // Net delta: outside window = 0 (refund + debit); inside = -1 (no refund + debit)
          const delta = (oldRefund ? 1 : 0) - 1;
          if (delta !== 0) {
            newStudents = advancedStudents.map(s => {
              if (s.id !== student.id) return s;
              const newCycles = s.plan_cycles.map(c => {
                if (c.id !== cycle.id) return c;
                if (c.credits_remaining === null) return c;
                return {
                  ...c,
                  credits_remaining: c.credits_remaining + delta,
                };
              });
              return { ...s, plan_cycles: newCycles };
            });
          }
        }

        const notif: Notification = {
          id: uid('notif'),
          recipient_id: student.id,
          recipient_role: 'student',
          timestamp: now.toISOString(),
          type: 'booking_rescheduled',
          title: 'Sessão remarcada',
          body: withinWindow
            ? 'Crédito original perdido, novo crédito utilizado.'
            : 'Sessão remarcada sem custo extra.',
          read: false,
        };

        set({
          bookings: newBookings,
          students: newStudents,
          notifications: [...state.notifications, notif],
        });

        return { ok: true, booking: newBooking };
      },

      setStudentPref: (student_id, pref) => {
        set(state => ({
          students: state.students.map(s =>
            s.id === student_id
              ? { ...s, preferences: { ...s.preferences, ...pref } }
              : s,
          ),
        }));
      },

      updateTrainerRecurring: (trainer_id, recurring) => {
        const state = get();
        const trainer = state.trainers.find(t => t.id === trainer_id);
        if (!trainer) return 0;
        const cancellations = findCascadeCancellations({
          trainer,
          bookings: state.bookings,
          newRecurring: recurring,
          newOneOffBlocks: trainer.one_off_blocks,
        });
        const patch = buildAvailabilityPatch(state, {
          trainer_id,
          cancellations,
          updateTrainer: t => ({ ...t, recurring_availability: recurring }),
        });
        set(patch);
        return cancellations.length;
      },

      addTrainerOneOffBlock: (trainer_id, blockInput) => {
        const state = get();
        const trainer = state.trainers.find(t => t.id === trainer_id);
        if (!trainer) return 0;
        const newBlock: OneOffBlock = { ...blockInput, id: uid('block') };
        const newOneOffs = [...trainer.one_off_blocks, newBlock];
        const cancellations = findCascadeCancellations({
          trainer,
          bookings: state.bookings,
          newRecurring: trainer.recurring_availability,
          newOneOffBlocks: newOneOffs,
        });
        const patch = buildAvailabilityPatch(state, {
          trainer_id,
          cancellations,
          updateTrainer: t => ({ ...t, one_off_blocks: newOneOffs }),
        });
        set(patch);
        return cancellations.length;
      },

      removeTrainerOneOffBlock: (trainer_id, block_id) => {
        set(state => ({
          trainers: state.trainers.map(t =>
            t.id === trainer_id
              ? {
                  ...t,
                  one_off_blocks: t.one_off_blocks.filter(b => b.id !== block_id),
                }
              : t,
          ),
        }));
      },

      updateStudioConfig: patch => {
        set(state => ({ studio: { ...state.studio, ...patch } }));
      },

      createPlan: input => {
        const newPlan: Plan = { ...input, id: uid('p'), active: true };
        set(state => ({ plans: [...state.plans, newPlan] }));
        return newPlan;
      },

      updatePlan: (id, patch) => {
        set(state => ({
          plans: state.plans.map(p => (p.id === id ? { ...p, ...patch } : p)),
        }));
      },

      togglePlanActive: id => {
        set(state => ({
          plans: state.plans.map(p =>
            p.id === id ? { ...p, active: !p.active } : p,
          ),
        }));
      },

      createTrainer: input => {
        const state = get();
        const email = input.email.trim().toLowerCase();
        const collides = state.trainers.some(
          t => t.email.toLowerCase() === email,
        );
        if (collides) return null;
        const newTrainer: Trainer = {
          id: uid('t'),
          name: input.name,
          email,
          phone: input.phone,
          bio: input.bio ?? '',
          modality: input.modality ?? 'Personal Training',
          capacity: input.capacity,
          photo_url: input.photo_url,
          active: true,
          recurring_availability: {
            0: [],
            1: [],
            2: [],
            3: [],
            4: [],
            5: [],
            6: [],
          },
          one_off_blocks: [],
        };
        set({ trainers: [...state.trainers, newTrainer] });
        return newTrainer;
      },

      updateTrainer: (id, patch) => {
        const state = get();
        if (typeof patch.email === 'string') {
          const email = patch.email.trim().toLowerCase();
          const collides = state.trainers.some(
            t => t.id !== id && t.email.toLowerCase() === email,
          );
          if (collides) return false;
          patch = { ...patch, email };
        }
        set({
          trainers: state.trainers.map(t =>
            t.id === id ? { ...t, ...patch } : t,
          ),
        });
        return true;
      },

      toggleTrainerActive: id => {
        set(state => ({
          trainers: state.trainers.map(t =>
            t.id === id ? { ...t, active: !t.active } : t,
          ),
        }));
      },

      createStudent: input => {
        const state = get();
        const email = input.email.trim().toLowerCase();
        const collides = state.students.some(
          s => s.email.toLowerCase() === email,
        );
        if (collides) return null;
        const newStudent: Student = {
          id: uid('s'),
          name: input.name,
          email,
          phone: input.phone,
          status: 'inactive',
          current_plan_cycle_id: null,
          plan_cycles: [],
          audit_log: [],
          preferences: { browse_mode: 'by_trainer' },
        };
        set({ students: [...state.students, newStudent] });
        return newStudent;
      },

      updateStudentInfo: (id, patch) => {
        const state = get();
        if (typeof patch.email === 'string') {
          const email = patch.email.trim().toLowerCase();
          const collides = state.students.some(
            s => s.id !== id && s.email.toLowerCase() === email,
          );
          if (collides) return false;
          patch = { ...patch, email };
        }
        set({
          students: state.students.map(s =>
            s.id === id ? { ...s, ...patch } : s,
          ),
        });
        return true;
      },

      assignPlanToStudent: ({ student_id, plan_id, payment, actor }) => {
        const state = get();
        const student = state.students.find(s => s.id === student_id);
        const plan = state.plans.find(p => p.id === plan_id);
        if (!student || !plan) return false;

        const now = new Date();
        const startDate = formatISO(now, { representation: 'date' });
        const endDate = formatISO(addDays(now, plan.duration_days), {
          representation: 'date',
        });

        const previousCycleId = student.current_plan_cycle_id;
        const closedCycles = student.plan_cycles.map(c => {
          if (c.id !== previousCycleId) return c;
          if (c.status !== 'active') return c;
          return { ...c, status: 'closed' as const };
        });

        const isRenewal = previousCycleId !== null;
        const monthlyReset =
          planNeedsMonthlyReset(plan.duration_days) && plan.credits !== null;
        const newCycle: PlanCycle = {
          id: uid('cycle'),
          plan_id: plan.id,
          plan_snapshot: {
            name: plan.name,
            credits: plan.credits,
            duration_days: plan.duration_days,
            price_brl: plan.price_brl,
          },
          start_date: startDate,
          end_date: endDate,
          credits_remaining: plan.credits,
          payment,
          status: payment ? 'active' : 'pending_payment',
          ...(monthlyReset && {
            monthly_window_start: formatISO(startOfMonth(now), {
              representation: 'date',
            }),
          }),
        };

        const auditAssign: AuditEntry = {
          id: uid('audit'),
          timestamp: now.toISOString(),
          type: isRenewal ? 'plan_renewed' : 'plan_assigned',
          actor,
          note: plan.name,
        };
        const auditPayment: AuditEntry | null = payment
          ? {
              id: uid('audit'),
              timestamp: now.toISOString(),
              type: 'payment_confirmed',
              actor,
              note: payment.note,
            }
          : null;

        set({
          students: state.students.map(s =>
            s.id === student_id
              ? {
                  ...s,
                  status: payment ? 'active' : 'pending_payment',
                  plan_cycles: [...closedCycles, newCycle],
                  current_plan_cycle_id: newCycle.id,
                  audit_log: [
                    ...s.audit_log,
                    auditAssign,
                    ...(auditPayment ? [auditPayment] : []),
                  ],
                }
              : s,
          ),
        });
        return true;
      },

      confirmPendingPayment: ({ student_id, payment, actor }) => {
        const state = get();
        const student = state.students.find(s => s.id === student_id);
        if (!student || student.status !== 'pending_payment') return false;
        const now = new Date();
        const audit: AuditEntry = {
          id: uid('audit'),
          timestamp: now.toISOString(),
          type: 'payment_confirmed',
          actor,
          note: payment.note,
        };
        set({
          students: state.students.map(s =>
            s.id === student_id
              ? {
                  ...s,
                  status: 'active',
                  plan_cycles: s.plan_cycles.map(c =>
                    c.id === s.current_plan_cycle_id
                      ? { ...c, payment, status: 'active' }
                      : c,
                  ),
                  audit_log: [...s.audit_log, audit],
                }
              : s,
          ),
        });
        return true;
      },

      adjustStudentCredits: ({ student_id, delta, note, actor }) => {
        const state = get();
        const student = state.students.find(s => s.id === student_id);
        if (!student || !student.current_plan_cycle_id) return false;
        const now = new Date();
        const audit: AuditEntry = {
          id: uid('audit'),
          timestamp: now.toISOString(),
          type: 'credit_adjustment',
          actor,
          delta,
          note,
        };
        const notif: Notification = {
          id: uid('notif'),
          recipient_id: student_id,
          recipient_role: 'student',
          timestamp: now.toISOString(),
          type: 'credit_adjusted',
          title: delta >= 0 ? 'Créditos adicionados' : 'Créditos ajustados',
          body: `${delta > 0 ? '+' : ''}${delta} crédito(s) · ${note}`,
          read: false,
        };
        set({
          students: state.students.map(s => {
            if (s.id !== student_id) return s;
            return {
              ...s,
              plan_cycles: s.plan_cycles.map(c => {
                if (c.id !== s.current_plan_cycle_id) return c;
                if (c.credits_remaining === null) return c;
                return {
                  ...c,
                  credits_remaining: Math.max(0, c.credits_remaining + delta),
                };
              }),
              audit_log: [...s.audit_log, audit],
            };
          }),
          notifications: [...state.notifications, notif],
        });
        return true;
      },

      markNotificationRead: id => {
        set(state => ({
          notifications: state.notifications.map(n =>
            n.id === id ? { ...n, read: true } : n,
          ),
        }));
      },

      markAllNotificationsRead: recipient_id => {
        set(state => ({
          notifications: state.notifications.map(n =>
            n.recipient_id === recipient_id ? { ...n, read: true } : n,
          ),
        }));
      },

      deactivateStudent: ({ student_id, actor }) => {
        const state = get();
        const now = new Date();
        const audit: AuditEntry = {
          id: uid('audit'),
          timestamp: now.toISOString(),
          type: 'deactivated',
          actor,
        };
        set({
          students: state.students.map(s =>
            s.id === student_id
              ? {
                  ...s,
                  status: 'inactive',
                  current_plan_cycle_id: null,
                  plan_cycles: s.plan_cycles.map(c =>
                    c.status === 'active'
                      ? { ...c, status: 'closed' }
                      : c,
                  ),
                  audit_log: [...s.audit_log, audit],
                }
              : s,
          ),
        });
      },
    }),
    {
      name: 'viva-fit-store',
      version: 6,
      migrate: (persisted: unknown, oldVersion: number) => {
        if (!persisted || typeof persisted !== 'object') {
          return persisted as never;
        }
        const p = persisted as State;
        const fresh = generateSeed();
        if (oldVersion < 2) {
          p.studio = { ...fresh.studio, ...p.studio };
        }
        if (oldVersion < 3) {
          // v2 → v3: refresh dos textos editoriais (about do studio + bios dos
          // trainers seedados) sem apagar edições do usuário em outros campos.
          p.studio = { ...p.studio, about: fresh.studio.about };
          const freshBios = new Map(fresh.trainers.map(t => [t.id, t.bio]));
          p.trainers = p.trainers.map(t =>
            freshBios.has(t.id) ? { ...t, bio: freshBios.get(t.id)! } : t,
          );
        }
        if (oldVersion < 6) {
          // v3 → v6: refresh das descrições dos planos seedados, mantendo
          // preço/créditos/duração/active intactos. v6 simplifica pra
          // "Yx por semana por Z dias".
          const freshDescriptions = new Map(
            fresh.plans.map(pl => [pl.id, pl.description]),
          );
          p.plans = p.plans.map(pl =>
            freshDescriptions.has(pl.id)
              ? { ...pl, description: freshDescriptions.get(pl.id)! }
              : pl,
          );
        }
        return p;
      },
    },
  ),
);

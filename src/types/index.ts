export type Role = 'admin' | 'trainer' | 'student';
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type TimeBlock = {
  start: string; // "HH:mm"
  end: string;
};

export type WeekSchedule = Record<Weekday, TimeBlock[]>;

export type StudioAddress = {
  street?: string;
  city: string;
  state: string;
  country: string;
};

export type StudioConfig = {
  name: string;
  /** Short pitch shown to students on /aluno/sobre. */
  about?: string;
  /** Year the studio opened — used to compute "X anos de história". */
  since_year?: number;
  address?: StudioAddress;
  /** International digits only, no leading +. Used by `wa.me/...`. */
  whatsapp?: string;
  email?: string;
  /** Instagram handle, with or without leading "@". */
  instagram?: string;
  operating_hours: WeekSchedule;
  cancellation_window_hours: number;
  session_duration_minutes: number;
};

export type OneOffBlock = {
  id: string;
  start: string; // ISO datetime
  end: string;
  reason?: string;
};

export type Trainer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
  modality: string;
  capacity: number;
  active: boolean;
  recurring_availability: WeekSchedule;
  one_off_blocks: OneOffBlock[];
  photo_url?: string;
};

export type Plan = {
  id: string;
  name: string;
  description: string;
  credits: number | null; // null = unlimited
  duration_days: number;
  price_brl: number;
  active: boolean;
};

export type PaymentMethod = 'pix' | 'cash' | 'card' | 'other';

export type PaymentRecord = {
  method: PaymentMethod;
  date: string; // ISO date
  note?: string;
};

export type PlanCycleStatus =
  | 'pending_payment'
  | 'active'
  | 'expired'
  | 'closed';

export type PlanCycle = {
  id: string;
  plan_id: string;
  plan_snapshot: {
    name: string;
    credits: number | null;
    duration_days: number;
    price_brl: number;
  };
  start_date: string;
  end_date: string;
  credits_remaining: number | null; // null = unlimited
  payment: PaymentRecord | null;
  status: PlanCycleStatus;
  /** ISO date (yyyy-MM-dd) marking the start of the current monthly window
   *  for plans whose credit cycle resets every calendar month (e.g., annual
   *  plans). When the calendar month changes, credits_remaining is reset to
   *  plan_snapshot.credits. Absent for plans without monthly reset (i.e., when
   *  the full plan duration fits within a single window — typically ≤ 31 days). */
  monthly_window_start?: string;
};

export type AuditEntryType =
  | 'plan_assigned'
  | 'payment_confirmed'
  | 'credit_adjustment'
  | 'plan_renewed'
  | 'deactivated'
  | 'reactivated';

export type AuditEntry = {
  id: string;
  timestamp: string;
  type: AuditEntryType;
  actor: string;
  delta?: number;
  note?: string;
};

export type StudentStatus = 'active' | 'pending_payment' | 'expired' | 'inactive';

export type Student = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: StudentStatus;
  current_plan_cycle_id: string | null;
  plan_cycles: PlanCycle[];
  audit_log: AuditEntry[];
  preferences: { browse_mode: 'by_trainer' | 'by_time' };
};

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export type Cancellation = {
  timestamp: string;
  initiated_by: 'student' | 'trainer' | 'admin';
  within_window: boolean;
  credit_returned: boolean;
};

export type Booking = {
  id: string;
  student_id: string;
  trainer_id: string;
  start: string; // ISO datetime
  duration_minutes: number;
  status: BookingStatus;
  cancellation: Cancellation | null;
  cancellation_window_hours_at_booking: number;
  plan_cycle_id_at_booking: string | null;
};

export type NotificationType =
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'booking_rescheduled'
  | 'cascade_cancelled'
  | 'plan_renewed'
  | 'credit_adjusted';

export type Notification = {
  id: string;
  recipient_id: string;
  recipient_role: Role;
  timestamp: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
};

export type Session = {
  current_user_id: string | null;
  current_role: Role | null;
};

export type AppUser =
  | { role: 'admin'; id: string; name: string }
  | { role: 'trainer'; id: string; name: string }
  | { role: 'student'; id: string; name: string };

import {
  addDays,
  formatISO,
  set,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns';
import type {
  Booking,
  Notification,
  Plan,
  PlanCycle,
  Student,
  StudioConfig,
  Trainer,
  WeekSchedule,
} from '../types';

let idCounter = 0;
function sid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

function at(date: Date, hours: number, minutes = 0): string {
  return set(date, { hours, minutes, seconds: 0, milliseconds: 0 }).toISOString();
}

function isoDate(date: Date): string {
  return formatISO(date, { representation: 'date' });
}

export function generateSeed() {
  idCounter = 0;
  const now = new Date();
  const today = startOfDay(now);
  // Anchor week to Monday for predictable seeding
  const thisMon = startOfWeek(today, { weekStartsOn: 1 });
  const nextMon = addDays(thisMon, 7);
  const lastMon = subDays(thisMon, 7);
  const twoWeeksOut = addDays(thisMon, 14);

  // ======================== STUDIO ========================
  const studioBlock: WeekSchedule = {
    0: [],
    1: [{ start: '06:00', end: '21:00' }],
    2: [{ start: '06:00', end: '21:00' }],
    3: [{ start: '06:00', end: '21:00' }],
    4: [{ start: '06:00', end: '21:00' }],
    5: [{ start: '06:00', end: '21:00' }],
    6: [{ start: '06:00', end: '21:00' }],
  };

  const studio: StudioConfig = {
    name: 'Viva Fit',
    about:
      'A Viva Fit é uma academia com treinos personalizados em Porto Belo! Trabalhamos com turmas pequenas, no máximo 4 alunos por sessão, sempre acompanhados de perto por um personal. Nossa proposta é oferecer um treino sério, com método e progressão, num ambiente que não tem a impessoalidade de uma academia grande. Cada aluno é cadastrado, conhecido pelo nome e tem sua evolução acompanhada.',
    since_year: 2023,
    address: {
      street: 'Rua das Palmeiras, 124 · Centro',
      city: 'Porto Belo',
      state: 'SC',
      country: 'Brasil',
    },
    whatsapp: '5547990001010',
    email: 'contato@vivafit.com.br',
    instagram: '@vivafit.studio',
    operating_hours: studioBlock,
    cancellation_window_hours: 12,
    session_duration_minutes: 60,
  };

  // ======================== TRAINERS ========================
  const trainerJordana: Trainer = {
    id: 't_jordana',
    name: 'Jordana Moraes',
    email: 'jordana@vivafit.com.br',
    phone: '(47) 99876-1122',
    bio: 'Formada em educação física pela UDESC, com especialização em treinamento funcional e mobilidade. Trabalha há 7 anos com alunos de diferentes idades e níveis, e gosta especialmente de quem está voltando a treinar depois de um tempo.',
    modality: 'Personal Training',
    capacity: 4,
    photo_url: 'https://i.pravatar.cc/160?img=47',
    active: true,
    recurring_availability: {
      0: [],
      1: [{ start: '07:00', end: '12:00' }, { start: '17:00', end: '21:00' }],
      2: [{ start: '07:00', end: '12:00' }, { start: '17:00', end: '21:00' }],
      3: [{ start: '07:00', end: '12:00' }, { start: '17:00', end: '21:00' }],
      4: [{ start: '07:00', end: '12:00' }, { start: '17:00', end: '21:00' }],
      5: [{ start: '07:00', end: '12:00' }, { start: '17:00', end: '21:00' }],
      6: [],
    },
    one_off_blocks: [
      {
        id: sid('block'),
        start: at(addDays(thisMon, 9), 7),  // próxima quarta de manhã (em 9 dias do início da semana)
        end: at(addDays(thisMon, 9), 12),
        reason: 'Consulta médica',
      },
    ],
  };

  const trainerHenrique: Trainer = {
    id: 't_henrique',
    name: 'Henrique Schmidt',
    email: 'henrique@vivafit.com.br',
    phone: '(47) 99654-3344',
    bio: 'Formado em educação física pela UFSC, com especialização em treinamento de força e condicionamento. Atleta amador de crossfit, traz para o estúdio uma abordagem mais técnica para quem busca ganho de força, hipertrofia ou performance. Paciente com iniciantes, exigente com quem quer evoluir.',
    modality: 'Personal Training',
    capacity: 4,
    photo_url: 'https://i.pravatar.cc/160?img=12',
    active: true,
    recurring_availability: {
      0: [],
      1: [{ start: '08:00', end: '12:00' }, { start: '14:00', end: '19:00' }],
      2: [{ start: '08:00', end: '12:00' }, { start: '14:00', end: '19:00' }],
      3: [{ start: '08:00', end: '12:00' }, { start: '14:00', end: '19:00' }],
      4: [{ start: '08:00', end: '12:00' }, { start: '14:00', end: '19:00' }],
      5: [{ start: '08:00', end: '12:00' }, { start: '14:00', end: '19:00' }],
      6: [{ start: '07:00', end: '12:00' }],
    },
    one_off_blocks: [
      {
        id: sid('block'),
        start: at(addDays(thisMon, 12), 0),  // dia inteiro daqui a quase 2 sem
        end: at(addDays(thisMon, 12), 23, 59),
        reason: 'Viagem',
      },
    ],
  };

  const trainers: Trainer[] = [trainerJordana, trainerHenrique];

  // ======================== PLANS ========================
  const planLeve: Plan = {
    id: 'p_leve',
    name: 'Plano Leve',
    description: '2x por semana por 30 dias',
    credits: 8,
    duration_days: 30,
    price_brl: 320,
    active: true,
  };
  const planRegular: Plan = {
    id: 'p_regular',
    name: 'Plano Regular',
    description: '3x por semana, por 30 dias',
    credits: 12,
    duration_days: 30,
    price_brl: 450,
    active: true,
  };
  const planLivre: Plan = {
    id: 'p_livre',
    name: 'Plano Livre',
    description: 'Sessões ilimitadas por 30 dias',
    credits: null,
    duration_days: 30,
    price_brl: 600,
    active: true,
  };
  const planAnual: Plan = {
    id: 'p_anual',
    name: 'Plano Anual',
    description: '3x por semana por 12 meses',
    credits: 12,
    duration_days: 365,
    price_brl: 4500,
    active: true,
  };
  const plans: Plan[] = [planLeve, planRegular, planLivre, planAnual];

  // ======================== HELPERS ========================
  function makeCycle(opts: {
    plan: Plan;
    start: Date;
    creditsRemaining?: number | null;
    payment: PlanCycle['payment'];
    status: PlanCycle['status'];
  }): PlanCycle {
    const start_date = isoDate(opts.start);
    const end_date = isoDate(addDays(opts.start, opts.plan.duration_days));
    return {
      id: sid('cycle'),
      plan_id: opts.plan.id,
      plan_snapshot: {
        name: opts.plan.name,
        credits: opts.plan.credits,
        duration_days: opts.plan.duration_days,
        price_brl: opts.plan.price_brl,
      },
      start_date,
      end_date,
      credits_remaining:
        opts.creditsRemaining !== undefined
          ? opts.creditsRemaining
          : opts.plan.credits,
      payment: opts.payment,
      status: opts.status,
    };
  }

  // ======================== STUDENTS ========================
  // Camila — ativa, Plano Regular, 8 créditos restantes (treinou 4 esta semana)
  const camilaCycle = makeCycle({
    plan: planRegular,
    start: subDays(today, 12),
    creditsRemaining: 8,
    payment: { method: 'pix', date: isoDate(subDays(today, 12)) },
    status: 'active',
  });
  const camila: Student = {
    id: 's_camila',
    name: 'Camila Ribeiro',
    email: 'camila.ribeiro@email.com',
    phone: '(47) 99111-2233',
    status: 'active',
    current_plan_cycle_id: camilaCycle.id,
    plan_cycles: [camilaCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 12), 9),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
        note: 'Renovação Plano Regular',
      },
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 12), 9, 5),
        type: 'payment_confirmed',
        actor: 'Manuela Fonseca',
        note: 'PIX',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  // Beatriz — ativa, Plano Leve, 2 créditos (low)
  const beatrizCycle = makeCycle({
    plan: planLeve,
    start: subDays(today, 20),
    creditsRemaining: 2,
    payment: { method: 'card', date: isoDate(subDays(today, 20)) },
    status: 'active',
  });
  const beatriz: Student = {
    id: 's_beatriz',
    name: 'Beatriz Almeida',
    email: 'bia@designstudio.co',
    phone: '(47) 99877-5566',
    status: 'active',
    current_plan_cycle_id: beatrizCycle.id,
    plan_cycles: [beatrizCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 20), 14),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
      },
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 20), 14, 2),
        type: 'payment_confirmed',
        actor: 'Manuela Fonseca',
        note: 'Cartão de crédito',
      },
    ],
    preferences: { browse_mode: 'by_time' },
  };

  // Roberto — ativo, Plano Livre (unlimited)
  const robertoCycle = makeCycle({
    plan: planLivre,
    start: subDays(today, 7),
    creditsRemaining: null,
    payment: { method: 'pix', date: isoDate(subDays(today, 7)) },
    status: 'active',
  });
  const roberto: Student = {
    id: 's_roberto',
    name: 'Roberto Lima',
    email: 'roberto.lima@email.com',
    phone: '(47) 98822-1100',
    status: 'active',
    current_plan_cycle_id: robertoCycle.id,
    plan_cycles: [robertoCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 7), 10),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
        note: 'Upgrade para Livre',
      },
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 7), 10, 3),
        type: 'payment_confirmed',
        actor: 'Manuela Fonseca',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  // Mariana — ativa, Plano Anual, 7 créditos no mês corrente
  const marianaCycle: PlanCycle = {
    ...makeCycle({
      plan: planAnual,
      start: subMonths(today, 4),
      creditsRemaining: 7,
      payment: { method: 'pix', date: isoDate(subMonths(today, 4)) },
      status: 'active',
    }),
    monthly_window_start: isoDate(startOfMonth(today)),
  };
  const mariana: Student = {
    id: 's_mariana',
    name: 'Mariana Costa',
    email: 'mari.costa@email.com',
    phone: '(47) 99334-7788',
    status: 'active',
    current_plan_cycle_id: marianaCycle.id,
    plan_cycles: [marianaCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subMonths(today, 4), 11),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
        note: 'Plano Anual à vista',
      },
      {
        id: sid('audit'),
        timestamp: at(subMonths(today, 4), 11, 5),
        type: 'payment_confirmed',
        actor: 'Manuela Fonseca',
        note: 'PIX à vista',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  // Lucas — expirado (plano expirou há 5 dias, sem renovar)
  const lucasCycle = makeCycle({
    plan: planRegular,
    start: subDays(today, 35),
    creditsRemaining: 0,
    payment: { method: 'pix', date: isoDate(subDays(today, 35)) },
    status: 'expired',
  });
  const lucas: Student = {
    id: 's_lucas',
    name: 'Lucas Barbosa',
    email: 'lucas.barbosa@email.com',
    phone: '(47) 99445-2211',
    status: 'expired',
    current_plan_cycle_id: lucasCycle.id,
    plan_cycles: [lucasCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 35), 16),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  // Aline — pendente pagamento (plano atribuído ontem, pagamento não confirmado)
  const alineCycle = makeCycle({
    plan: planRegular,
    start: subDays(today, 1),
    creditsRemaining: 12,
    payment: null,
    status: 'pending_payment',
  });
  const aline: Student = {
    id: 's_aline',
    name: 'Aline Pereira',
    email: 'aline.p@gmail.com',
    phone: '(47) 99220-9911',
    status: 'pending_payment',
    current_plan_cycle_id: alineCycle.id,
    plan_cycles: [alineCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 1), 15),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
        note: 'Aguardando confirmação de PIX',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  // Pedro — recém renovado (renovou ontem)
  const pedroOldCycle = makeCycle({
    plan: planRegular,
    start: subDays(today, 31),
    creditsRemaining: 0,
    payment: { method: 'pix', date: isoDate(subDays(today, 31)) },
    status: 'closed',
  });
  const pedroCycle = makeCycle({
    plan: planRegular,
    start: subDays(today, 1),
    creditsRemaining: 11,
    payment: { method: 'pix', date: isoDate(subDays(today, 1)) },
    status: 'active',
  });
  const pedro: Student = {
    id: 's_pedro',
    name: 'Pedro Silva',
    email: 'pedro.silva@email.com',
    phone: '(47) 99008-3344',
    status: 'active',
    current_plan_cycle_id: pedroCycle.id,
    plan_cycles: [pedroOldCycle, pedroCycle],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 31), 10),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
      },
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 1), 9),
        type: 'plan_renewed',
        actor: 'Manuela Fonseca',
        note: 'Renovação Regular',
      },
      {
        id: sid('audit'),
        timestamp: at(subDays(today, 1), 9, 2),
        type: 'payment_confirmed',
        actor: 'Manuela Fonseca',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  // Tatiana — desativada
  const tatianaOld = makeCycle({
    plan: planLeve,
    start: subMonths(today, 3),
    creditsRemaining: 0,
    payment: { method: 'cash', date: isoDate(subMonths(today, 3)) },
    status: 'closed',
  });
  const tatiana: Student = {
    id: 's_tatiana',
    name: 'Tatiana Rocha',
    email: 'taty.rocha@email.com',
    phone: '(47) 99550-7722',
    status: 'inactive',
    current_plan_cycle_id: null,
    plan_cycles: [tatianaOld],
    audit_log: [
      {
        id: sid('audit'),
        timestamp: at(subMonths(today, 3), 11),
        type: 'plan_assigned',
        actor: 'Manuela Fonseca',
      },
      {
        id: sid('audit'),
        timestamp: at(subMonths(today, 1), 10),
        type: 'deactivated',
        actor: 'Manuela Fonseca',
        note: 'Mudou de cidade',
      },
    ],
    preferences: { browse_mode: 'by_trainer' },
  };

  const students: Student[] = [
    camila,
    beatriz,
    roberto,
    mariana,
    lucas,
    aline,
    pedro,
    tatiana,
  ];

  // ======================== BOOKINGS ========================
  function makeBooking(opts: {
    student: Student;
    trainer_id: string;
    start: string;
    status?: 'confirmed' | 'cancelled' | 'completed';
    cancellation?: Booking['cancellation'];
  }): Booking {
    return {
      id: sid('book'),
      student_id: opts.student.id,
      trainer_id: opts.trainer_id,
      start: opts.start,
      duration_minutes: 60,
      status: opts.status ?? 'confirmed',
      cancellation: opts.cancellation ?? null,
      cancellation_window_hours_at_booking: 12,
      plan_cycle_id_at_booking: opts.student.current_plan_cycle_id,
    };
  }

  const bookings: Booking[] = [];

  // Camila — Tue/Thu 7:00 com Jordana
  // Passadas (completas)
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(lastMon, 1), 7), status: 'completed' }));
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(lastMon, 3), 7), status: 'completed' }));
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(thisMon, 1), 7), status: 'completed' }));
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(thisMon, 3), 7), status: 'completed' }));
  // Futuras
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(nextMon, 1), 7) }));
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(nextMon, 3), 7) }));
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(twoWeeksOut, 1), 7) }));
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(addDays(twoWeeksOut, 3), 7) }));

  // Beatriz — caótica
  bookings.push(makeBooking({ student: beatriz, trainer_id: 't_henrique', start: at(addDays(lastMon, 4), 18), status: 'completed' }));
  bookings.push(makeBooking({
    student: beatriz,
    trainer_id: 't_jordana',
    start: at(addDays(lastMon, 0), 17),
    status: 'cancelled',
    cancellation: {
      timestamp: at(subDays(addDays(lastMon, 0), 1), 14),
      initiated_by: 'student',
      within_window: false,
      credit_returned: true,
    },
  }));
  bookings.push(makeBooking({ student: beatriz, trainer_id: 't_henrique', start: at(addDays(thisMon, 2), 11), status: 'completed' }));
  bookings.push(makeBooking({ student: beatriz, trainer_id: 't_henrique', start: at(addDays(nextMon, 0), 17) }));
  // Cascade-cancelled — Beatriz tinha Wed 11h com Jordana, mas Jordana criou one-off "consulta médica"
  bookings.push(makeBooking({
    student: beatriz,
    trainer_id: 't_jordana',
    start: at(addDays(thisMon, 9), 11),
    status: 'cancelled',
    cancellation: {
      timestamp: at(subDays(today, 2), 10),
      initiated_by: 'trainer',
      within_window: false,
      credit_returned: true,
    },
  }));

  // Roberto — unlimited, treina muito
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_jordana', start: at(addDays(thisMon, 0), 8), status: 'completed' }));
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_henrique', start: at(addDays(thisMon, 2), 18), status: 'completed' }));
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_jordana', start: at(addDays(nextMon, 0), 8) }));
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_henrique', start: at(addDays(nextMon, 1), 19) }));
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_jordana', start: at(addDays(nextMon, 3), 8) }));
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_henrique', start: at(addDays(nextMon, 5), 9) }));

  // Mariana — anual
  bookings.push(makeBooking({ student: mariana, trainer_id: 't_jordana', start: at(addDays(thisMon, 1), 8), status: 'completed' }));
  bookings.push(makeBooking({ student: mariana, trainer_id: 't_henrique', start: at(addDays(thisMon, 3), 16), status: 'completed' }));
  bookings.push(makeBooking({ student: mariana, trainer_id: 't_jordana', start: at(addDays(nextMon, 2), 8) }));
  bookings.push(makeBooking({ student: mariana, trainer_id: 't_henrique', start: at(addDays(nextMon, 4), 16) }));

  // Pedro — recém renovado, ainda não treinou no novo ciclo
  bookings.push(makeBooking({ student: pedro, trainer_id: 't_henrique', start: at(addDays(nextMon, 0), 18) }));
  bookings.push(makeBooking({ student: pedro, trainer_id: 't_jordana', start: at(addDays(nextMon, 4), 17) }));
  // Pedro também tem um cancelado dentro da janela (forfeit) do ciclo anterior
  bookings.push(makeBooking({
    student: pedro,
    trainer_id: 't_jordana',
    start: at(subDays(today, 5), 17),
    status: 'cancelled',
    cancellation: {
      timestamp: at(subDays(today, 5), 11),
      initiated_by: 'student',
      within_window: true,
      credit_returned: false,
    },
  }));

  // Sessões de hoje — garantem que a "Hoje" do trainer sempre tenha conteúdo,
  // independente do dia da semana em que o protótipo seja aberto.
  // Jordana: 3 sessões espalhadas pelo dia (manhã, meio-dia, noite).
  bookings.push(makeBooking({ student: camila, trainer_id: 't_jordana', start: at(today, 7) }));
  bookings.push(makeBooking({ student: roberto, trainer_id: 't_jordana', start: at(today, 11) }));
  bookings.push(makeBooking({ student: beatriz, trainer_id: 't_jordana', start: at(today, 19) }));
  // Henrique: 2 sessões (manhã e tarde).
  bookings.push(makeBooking({ student: mariana, trainer_id: 't_henrique', start: at(today, 9) }));
  bookings.push(makeBooking({ student: pedro, trainer_id: 't_henrique', start: at(today, 15) }));

  // ======================== NOTIFICATIONS (sample) ========================
  const notifications: Notification[] = [
    {
      id: sid('notif'),
      recipient_id: beatriz.id,
      recipient_role: 'student',
      timestamp: at(subDays(today, 2), 10),
      type: 'cascade_cancelled',
      title: 'Sessão cancelada pela Jordana',
      body: 'A Jordana criou um bloqueio na quarta de manhã. Sua sessão de quarta às 11:00 foi cancelada e o crédito devolvido.',
      read: false,
    },
    {
      id: sid('notif'),
      recipient_id: pedro.id,
      recipient_role: 'student',
      timestamp: at(subDays(today, 1), 9, 2),
      type: 'plan_renewed',
      title: 'Plano renovado',
      body: 'Plano Regular ativo com 12 créditos até daqui a 30 dias.',
      read: true,
    },
  ];

  return {
    studio,
    trainers,
    plans,
    students,
    bookings,
    notifications,
  };
}

import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarPlus,
  ChevronRight,
  Tag,
  UserPlus,
  Users2,
} from 'lucide-react';
import { addDays, isBefore, parseISO } from 'date-fns';
import { useStore } from '../../store';
import { formatTime } from '../../lib/format';
import { getExpiredCycles, getRenewalSoonStudents } from '../../lib/admin';
import { getEffectiveCreditsRemaining } from '../../lib/cycles';
import { getTrainerSessions, todayBounds, type TrainerSession } from '../../lib/trainer';
import { Avatar } from '../../components/Avatar';

function badgeForFill(enrolled: number, capacity: number): string {
  if (enrolled === 0) return 'badge badge-full';
  if (enrolled === capacity) return 'badge badge-filling';
  return 'badge badge-available';
}

export function AdminHome() {
  const trainers = useStore(s => s.trainers);
  const bookings = useStore(s => s.bookings);
  const students = useStore(s => s.students);

  const [from, to] = todayBounds();
  const todaySessions: (TrainerSession & { trainer_name: string })[] = [];
  for (const t of trainers) {
    if (!t.active) continue;
    const sessions = getTrainerSessions({
      trainer: t,
      bookings,
      students,
      from,
      to,
    });
    for (const s of sessions) {
      todaySessions.push({ ...s, trainer_name: t.name });
    }
  }
  todaySessions.sort((a, b) => a.start.localeCompare(b.start));

  const totalSlots = todaySessions.reduce((acc, s) => acc + s.capacity, 0);
  const occupiedSlots = todaySessions.reduce(
    (acc, s) => acc + s.enrolled.length,
    0,
  );
  const occupancyPct =
    totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

  const pendingStudents = students.filter(
    s => s.status === 'pending_payment',
  );
  const renewalSoon = getRenewalSoonStudents(students);
  const now = new Date();
  const horizon = addDays(now, 7);
  let lowCreditCount = 0;
  let expiringCount = 0;
  for (const s of renewalSoon) {
    const cycle = s.plan_cycles.find(c => c.id === s.current_plan_cycle_id);
    if (!cycle) continue;
    const eff = getEffectiveCreditsRemaining(cycle, now);
    if (eff !== null && eff <= 2) lowCreditCount++;
    const endDate = parseISO(cycle.end_date);
    if (isBefore(endDate, horizon) && !isBefore(endDate, now)) expiringCount++;
  }
  const renewalSubtitle =
    lowCreditCount > 0 && expiringCount === 0
      ? 'créditos zerando'
      : expiringCount > 0 && lowCreditCount === 0
        ? 'plano vencendo'
        : 'para renovar';
  const expiredCycles = getExpiredCycles(students);
  const expiredPlanStudents = students.filter(s => s.status === 'expired');

  const hasPending = pendingStudents.length > 0;
  const hasRenewal = renewalSoon.length > 0;
  const hasExpiredCycles = expiredCycles.length > 0;
  const hasExpiredPlans = expiredPlanStudents.length > 0;

  const totalActions =
    Number(hasPending) +
    Number(hasRenewal) +
    Number(hasExpiredCycles) +
    Number(hasExpiredPlans);

  return (
    <div className="screen">
      {totalActions > 0 && (
        <>
          <p className="text-micro">
            {totalActions} {totalActions === 1 ? 'ação esperando' : 'ações esperando'} por
            você
          </p>
          <div
            className="stack"
            style={{ marginTop: 'var(--space-md)' }}
          >
            {hasPending && (
              <div className="admin-action-pending">
                <p
                  className="text-micro"
                  style={{ color: 'var(--state-cancelled)' }}
                >
                  Pagamentos pendentes · {pendingStudents.length}
                </p>
                <p
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 18,
                    fontWeight: 500,
                    marginTop: 'var(--space-xs)',
                  }}
                >
                  {pendingStudents.length === 1
                    ? '1 aluno aguardando confirmação'
                    : `${pendingStudents.length} alunos aguardando confirmação`}
                </p>
                <div style={{ marginTop: 'var(--space-md)' }}>
                  {pendingStudents.map(s => (
                    <Link
                      key={s.id}
                      to={`/admin/alunos/${s.id}`}
                      className="admin-action-pending-row"
                    >
                      <span style={{ flex: 1, fontSize: 14 }}>{s.name}</span>
                      <ChevronRight size={16} color="var(--muted)" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {hasRenewal && (
              <Link
                to="/admin/alunos?filter=low_credits"
                className="admin-action-card"
              >
                <span className="admin-action-card-text">
                  <span className="text-micro">Renovação essa semana</span>
                  <span className="admin-action-card-title">
                    {renewalSoon.length}{' '}
                    {renewalSoon.length === 1 ? 'aluno' : 'alunos'} ·{' '}
                    {renewalSubtitle}
                  </span>
                </span>
                <ChevronRight size={18} color="var(--muted)" />
              </Link>
            )}

            {hasExpiredCycles && (
              <Link
                to="/admin/alunos/creditos-expirados"
                className="admin-action-card"
              >
                <span className="admin-action-card-text">
                  <span
                    className="text-micro"
                    style={{ color: 'var(--state-cancelled)' }}
                  >
                    Créditos expirados · {expiredCycles.length}{' '}
                    {expiredCycles.length === 1 ? 'aluno' : 'alunos'}
                  </span>
                  <span className="admin-action-card-title">
                    Revisar e restaurar se for o caso
                  </span>
                  <span
                    className="text-small text-muted"
                    style={{ marginTop: 'var(--space-xs)' }}
                  >
                    <AlertCircle
                      size={11}
                      style={{ marginRight: 2, verticalAlign: -1 }}
                    />
                    Acidentes acontecem — você pode devolver créditos perdidos.
                  </span>
                </span>
                <ChevronRight size={18} color="var(--muted)" />
              </Link>
            )}

            {hasExpiredPlans && (
              <Link
                to="/admin/alunos?filter=expired"
                className="admin-action-card"
              >
                <span className="admin-action-card-text">
                  <span className="text-micro">Planos vencidos</span>
                  <span className="admin-action-card-title">
                    {expiredPlanStudents.length}{' '}
                    {expiredPlanStudents.length === 1 ? 'aluno sem plano' : 'alunos sem plano'}{' '}
                    ativo
                  </span>
                </span>
                <ChevronRight size={18} color="var(--muted)" />
              </Link>
            )}
          </div>
        </>
      )}

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Hoje no estúdio</h2>
      <div
        className="row"
        style={{
          marginTop: 'var(--space-md)',
          gap: 'var(--space-sm)',
          alignItems: 'stretch',
        }}
      >
        <div className="metric-tile metric-tile-sessions">
          <p className="text-micro">Sessões hoje</p>
          <p className="heading-display">{todaySessions.length}</p>
        </div>
        <div
          className="metric-tile metric-tile-occupancy"
          style={{ flex: 1 }}
        >
          <p>
            <strong>{occupiedSlots}</strong>{' '}
            <span style={{ color: 'var(--text-soft)' }}>
              de {totalSlots} {totalSlots === 1 ? 'vaga ocupada' : 'vagas ocupadas'}
            </span>
          </p>
          <div
            className="capacity-bar"
            role="progressbar"
            aria-valuenow={occupancyPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${occupancyPct}% de ocupação`}
          >
            <div
              className="capacity-bar-fill"
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
        </div>
      </div>

      {todaySessions.length === 0 ? (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-md)' }}
        >
          Nenhuma sessão agendada para hoje.
        </p>
      ) : (
        <div
          className="stack-sm"
          style={{ marginTop: 'var(--space-md)' }}
        >
          {todaySessions.map(s => (
            <Link
              key={`${s.trainer_id}_${s.start}`}
              to={`/admin/trainer/${s.trainer_id}/sessao?start=${encodeURIComponent(s.start)}`}
              className="session-row"
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="session-row-time">{formatTime(s.start)}</p>
                <p className="session-row-trainer">com {s.trainer_name}</p>
              </div>
              <span
                className={badgeForFill(s.enrolled.length, s.capacity)}
                style={{ flexShrink: 0 }}
              >
                {s.enrolled.length}/{s.capacity} inscritos
              </span>
            </Link>
          ))}
        </div>
      )}

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Ações rápidas</h2>
      <div
        className="row"
        style={{
          marginTop: 'var(--space-md)',
          gap: 'var(--space-sm)',
          alignItems: 'stretch',
        }}
      >
        <Link to="/admin/agendar-aluno" className="admin-quick-action">
          <span className="admin-quick-action-icon" aria-hidden="true">
            <CalendarPlus size={20} />
          </span>
          <span style={{ minWidth: 0 }}>
            <p className="admin-quick-action-title">Agendar</p>
            <p className="admin-quick-action-sub">para um aluno</p>
          </span>
        </Link>
        <Link to="/admin/alunos?new=1" className="admin-quick-action">
          <span className="admin-quick-action-icon" aria-hidden="true">
            <UserPlus size={20} />
          </span>
          <span style={{ minWidth: 0 }}>
            <p className="admin-quick-action-title">Cadastrar</p>
            <p className="admin-quick-action-sub">novo aluno</p>
          </span>
        </Link>
      </div>

      {/* Trainer pivots */}
      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Agendas dos trainers</h2>
      <div className="admin-grid" style={{ marginTop: 'var(--space-md)' }}>
        {trainers
          .filter(t => t.active)
          .map(t => (
            <Link
              key={t.id}
              to={`/admin/trainer/${t.id}`}
              className="trainer-pivot-card"
            >
              <Avatar
                name={t.name}
                photoUrl={t.photo_url}
                size={56}
                fontSize={18}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="text-micro">{t.modality}</p>
                <p
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 18,
                    fontWeight: 500,
                    marginTop: 'var(--space-xs)',
                  }}
                >
                  {t.name}
                </p>
                <p
                  className="text-small text-muted"
                  style={{ marginTop: 2 }}
                >
                  Capacidade por sessão: {t.capacity}
                </p>
              </div>
            </Link>
          ))}
      </div>

      {/* Bottom navigation shortcuts */}
      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Áreas administrativas</h2>
      <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
        <Link to="/admin/planos" className="admin-link-card">
          <span className="admin-link-card-icon" aria-hidden="true">
            <Tag size={18} />
          </span>
          <span className="admin-link-card-text">
            <span className="admin-link-card-title">Catálogo de planos</span>
            <span className="admin-link-card-desc">
              Criar, editar e desativar planos vendidos
            </span>
          </span>
          <ChevronRight size={18} aria-hidden="true" color="var(--muted)" />
        </Link>
        <Link to="/admin/trainers" className="admin-link-card">
          <span className="admin-link-card-icon" aria-hidden="true">
            <Users2 size={18} />
          </span>
          <span className="admin-link-card-text">
            <span className="admin-link-card-title">Trainers</span>
            <span className="admin-link-card-desc">
              Cadastro e capacidade da equipe
            </span>
          </span>
          <ChevronRight size={18} aria-hidden="true" color="var(--muted)" />
        </Link>
      </div>
    </div>
  );
}

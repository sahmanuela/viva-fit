import { addMinutes, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Link, Navigate } from 'react-router-dom';
import { CalendarPlus, ChevronRight } from 'lucide-react';
import { useStore } from '../../store';
import { capitalize } from '../../lib/format';
import { getTrainerSessions, todayBounds } from '../../lib/trainer';
import { TrainerSessionCard } from '../../components/TrainerSessionCard';

export function TrainerHome() {
  const session = useStore(s => s.session);
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === session.current_user_id),
  );
  const bookings = useStore(s => s.bookings);
  const students = useStore(s => s.students);

  if (!trainer) return <Navigate to="/login" replace />;

  const [from, to] = todayBounds();
  const now = new Date();
  const sessions = getTrainerSessions({
    trainer,
    bookings,
    students,
    from,
    to,
  }).filter(s => {
    const end = addMinutes(parseISO(s.start), s.duration_minutes);
    return end.getTime() > now.getTime();
  });

  const totalEnrolled = sessions.reduce((acc, s) => acc + s.enrolled.length, 0);
  const eyebrow = `Hoje · ${capitalize(
    format(new Date(), "EEEE '·' d 'de' MMMM", { locale: ptBR }),
  )}`;
  const firstName = trainer.name.split(' ')[0];

  return (
    <div className="screen">
      <p className="text-micro">{eyebrow}</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Bom dia, {firstName}</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {sessions.length === 0
          ? 'Nenhuma sessão hoje.'
          : `${sessions.length} ${
              sessions.length === 1 ? 'sessão' : 'sessões'
            } · ${totalEnrolled} ${
              totalEnrolled === 1 ? 'aluno inscrito' : 'alunos inscritos'
            }`}
      </p>

      {sessions.length === 0 ? (
        <div
          style={{
            marginTop: 'var(--space-2xl)',
            padding: 'var(--space-2xl) var(--space-lg)',
            textAlign: 'center',
            background: 'var(--surface)',
            border: '1px dashed var(--border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <p
            className="heading-display"
            style={{ fontSize: 22, color: 'var(--text-soft)' }}
          >
            Dia livre
          </p>
          <p
            className="text-small text-muted"
            style={{ marginTop: 'var(--space-sm)' }}
          >
            Aproveita pra descansar ou planejar a próxima semana.
          </p>
        </div>
      ) : (
        <>
          <h2 style={{ marginTop: 'var(--space-2xl)' }}>Próximas sessões</h2>
          <div className="stack" style={{ marginTop: 'var(--space-lg)' }}>
            {sessions.map(s => (
              <TrainerSessionCard key={s.start} session={s} showEnrolled />
            ))}
          </div>
        </>
      )}

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Ações rápidas</h2>
      <Link
        to="/trainer/agendar-aluno"
        className="admin-link-card"
        style={{ marginTop: 'var(--space-lg)' }}
      >
        <span
          className="admin-link-card-icon"
          aria-hidden="true"
          style={{ width: 56, height: 56 }}
        >
          <CalendarPlus size={24} />
        </span>
        <span className="admin-link-card-text">
          <span className="admin-link-card-title">Agendar para aluno</span>
          <span className="admin-link-card-desc">
            Reservar uma sessão em nome de um aluno
          </span>
        </span>
        <ChevronRight size={18} aria-hidden="true" color="var(--muted)" />
      </Link>
    </div>
  );
}

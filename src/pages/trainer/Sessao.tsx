import { ChevronLeft } from 'lucide-react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../../store';
import { SessionDetailBody } from '../../components/SessionDetailBody';

export function TrainerSessao() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const start = searchParams.get('start');

  const session = useStore(s => s.session);
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === session.current_user_id),
  );

  if (!trainer) return <Navigate to="/login" replace />;
  if (!start) return <Navigate to="/trainer" replace />;

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>

      <p className="text-micro">Sessão</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Detalhes da sessão</h1>

      <SessionDetailBody trainer={trainer} start={start} />
    </div>
  );
}

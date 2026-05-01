import { ChevronLeft } from 'lucide-react';
import {
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { useStore } from '../../store';
import { SessionDetailBody } from '../../components/SessionDetailBody';

export function AdminTrainerSessao() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const start = searchParams.get('start');

  const trainer = useStore(s => s.trainers.find(t => t.id === id));

  if (!trainer) return <Navigate to="/admin/trainers" replace />;
  if (!start) return <Navigate to={`/admin/trainer/${id}`} replace />;

  return (
    <div className="screen">
      <button
        type="button"
        className="session-detail-back"
        onClick={() => navigate(-1)}
      >
        <ChevronLeft size={16} /> Voltar
      </button>

      <p className="text-micro">Sessão · admin (somente leitura)</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Detalhes da sessão</h1>

      <SessionDetailBody trainer={trainer} start={start} />
    </div>
  );
}

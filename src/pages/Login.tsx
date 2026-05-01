import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from '../store';
import type { Role } from '../types';

const ROLE_HOME: Record<Role, string> = {
  student: '/aluno',
  trainer: '/trainer',
  admin: '/admin',
};

const ROLE_LABEL: Record<Role, string> = {
  student: 'Aluna',
  trainer: 'Trainer',
  admin: 'Admin',
};

const OPTIONS: Array<{ id: string; name: string; role: Role; description: string }> = [
  {
    id: 's_camila',
    name: 'Camila Ribeiro',
    role: 'student',
    description: 'Plano Regular · 8 créditos · rotina Ter/Qui',
  },
  {
    id: 't_jordana',
    name: 'Jordana Moraes',
    role: 'trainer',
    description: 'Roster do dia, agenda da semana',
  },
  {
    id: 'a_manuela',
    name: 'Manuela Fonseca',
    role: 'admin',
    description: 'Estúdio, planos, alunos, pagamentos',
  },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();
}

export function Login() {
  const navigate = useNavigate();
  const session = useStore(s => s.session);
  const setSession = useStore(s => s.setSession);
  const studio = useStore(s => s.studio);

  useEffect(() => {
    if (session.current_user_id && session.current_role) {
      navigate(ROLE_HOME[session.current_role], { replace: true });
    }
  }, [session, navigate]);

  function pick(id: string, role: Role) {
    setSession({ current_user_id: id, current_role: role });
    navigate(ROLE_HOME[role], { replace: true });
  }

  return (
    <div className="login-shell">
      <div style={{ textAlign: 'center' }}>
        <h1 className="login-wordmark">{studio.name}</h1>
        <p className="login-tagline">
          Escolha um perfil para entrar na demo. Esta tela substitui a autenticação real do produto.
        </p>
      </div>

      <div className="login-options">
        {OPTIONS.map(opt => (
          <button
            key={opt.id}
            type="button"
            className="login-option"
            onClick={() => pick(opt.id, opt.role)}
          >
            <span className="login-option-avatar">{getInitials(opt.name)}</span>
            <span className="login-option-text">
              <span className="login-option-name">{opt.name}</span>
              <span className="login-option-role">
                {ROLE_LABEL[opt.role]} · {opt.description}
              </span>
            </span>
          </button>
        ))}
      </div>

      <p className="login-disclaimer">
        Você pode trocar de conta a qualquer momento pelo seletor no topo do app.
      </p>
    </div>
  );
}

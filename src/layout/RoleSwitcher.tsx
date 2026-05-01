import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useStore } from '../store';
import type { Role } from '../types';

const HOME_BY_ROLE: Record<Role, string> = {
  student: '/aluno',
  trainer: '/trainer',
  admin: '/admin',
};

const ROLE_LABEL: Record<Role, string> = {
  student: 'Aluna',
  trainer: 'Trainer',
  admin: 'Admin',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();
}

export function RoleSwitcher() {
  const navigate = useNavigate();
  const session = useStore(s => s.session);
  const students = useStore(s => s.students);
  const trainers = useStore(s => s.trainers);
  const setSession = useStore(s => s.setSession);

  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const currentName = (() => {
    if (!session.current_user_id || !session.current_role) return '—';
    if (session.current_role === 'admin') return 'Manuela Fonseca';
    if (session.current_role === 'trainer') {
      return trainers.find(t => t.id === session.current_user_id)?.name ?? '—';
    }
    return students.find(s => s.id === session.current_user_id)?.name ?? '—';
  })();

  const options: Array<{ id: string; name: string; role: Role; hint?: string }> = [
    { id: 's_camila', name: 'Camila Ribeiro', role: 'student', hint: 'Regular · 8 créditos' },
    { id: 's_beatriz', name: 'Beatriz Almeida', role: 'student', hint: 'Leve · 2 créditos' },
    { id: 's_roberto', name: 'Roberto Lima', role: 'student', hint: 'Livre (ilimitado)' },
    { id: 's_mariana', name: 'Mariana Costa', role: 'student', hint: 'Anual · 7 créditos' },
    { id: 's_pedro', name: 'Pedro Silva', role: 'student', hint: 'Recém renovado' },
    { id: 's_aline', name: 'Aline Pereira', role: 'student', hint: 'Pendente pagamento' },
    { id: 's_lucas', name: 'Lucas Barbosa', role: 'student', hint: 'Plano expirado' },
    { id: 's_tatiana', name: 'Tatiana Rocha', role: 'student', hint: 'Desativada' },
    { id: 't_jordana', name: 'Jordana Moraes', role: 'trainer' },
    { id: 't_henrique', name: 'Henrique Schmidt', role: 'trainer' },
    { id: 'a_manuela', name: 'Manuela Fonseca', role: 'admin' },
  ];

  function pick(id: string, role: Role) {
    setSession({ current_user_id: id, current_role: role });
    setOpen(false);
    navigate(HOME_BY_ROLE[role]);
  }

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className="role-switcher"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {session.current_role ? ROLE_LABEL[session.current_role] : '—'}
        </span>
        <span style={{ marginLeft: 4 }}>{getInitials(currentName)}</span>
        <ChevronDown size={14} />
      </button>

      {open && (
        <div className="role-switcher-menu" role="menu">
          <p className="text-micro" style={{ padding: 'var(--space-sm) var(--space-md)' }}>
            Trocar de conta (demo)
          </p>
          {options.map(opt => (
            <button
              key={opt.id}
              type="button"
              className="role-switcher-option"
              onClick={() => pick(opt.id, opt.role)}
            >
              <span className="role-switcher-option-name">{opt.name}</span>
              <span className="role-switcher-option-role">
                {ROLE_LABEL[opt.role]}
                {opt.hint ? ` · ${opt.hint}` : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { filterStudents, type StudentFilter } from '../../lib/admin';
import {
  getEffectiveCreditsRemaining,
} from '../../lib/cycles';
import { getCurrentCycle, isUnlimitedCycle } from '../../lib/student';
import { StudentInfoSheet } from '../../components/StudentInfoSheet';
import { SelectSheet } from '../../components/SelectSheet';
import type { Student } from '../../types';

function getPlanSubtitle(student: Student): string {
  const cycle = getCurrentCycle(student);
  if (!cycle) return 'Sem plano ativo';
  if (student.status === 'pending_payment') {
    return `${cycle.plan_snapshot.name} · aguardando pagamento`;
  }
  if (student.status === 'expired') {
    return `${cycle.plan_snapshot.name} · plano expirado`;
  }
  if (isUnlimitedCycle(cycle)) {
    return `${cycle.plan_snapshot.name} · acesso ilimitado`;
  }
  const eff = getEffectiveCreditsRemaining(cycle) ?? 0;
  const total = cycle.plan_snapshot.credits ?? 0;
  return `${cycle.plan_snapshot.name} · ${eff} de ${total} créditos restantes`;
}

const FILTERS: { value: StudentFilter; label: string }[] = [
  { value: 'all', label: 'Todos os alunos' },
  { value: 'active', label: 'Ativos' },
  { value: 'low_credits', label: 'Créditos zerando' },
  { value: 'expired_credits', label: 'Créditos expirados' },
  { value: 'pending_payment', label: 'Aguardando pagamento' },
  { value: 'expired', label: 'Plano expirado' },
  { value: 'inactive', label: 'Conta desativada' },
];

const STATUS_LABEL: Record<Student['status'], string> = {
  active: 'Ativo',
  pending_payment: 'Pendente',
  expired: 'Expirado',
  inactive: 'Inativo',
};

const STATUS_BADGE: Record<Student['status'], string> = {
  active: 'badge badge-available',
  pending_payment: 'badge badge-pending',
  expired: 'badge badge-cancelled',
  inactive: 'badge badge-full',
};

export function AdminAlunos() {
  const navigate = useNavigate();
  const students = useStore(s => s.students);
  const createStudent = useStore(s => s.createStudent);
  const pushToast = useToastStore(s => s.push);

  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilter: StudentFilter = (() => {
    const raw = searchParams.get('filter');
    const valid: StudentFilter[] = [
      'all',
      'active',
      'low_credits',
      'expired_credits',
      'pending_payment',
      'expired',
      'inactive',
    ];
    return (valid as string[]).includes(raw ?? '') ? (raw as StudentFilter) : 'all';
  })();
  const [filter, setFilter] = useState<StudentFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [filterPickerOpen, setFilterPickerOpen] = useState(false);

  const counts = useMemo(() => {
    const out: Record<StudentFilter, number> = {
      all: 0,
      active: 0,
      low_credits: 0,
      expired_credits: 0,
      pending_payment: 0,
      expired: 0,
      inactive: 0,
    };
    for (const f of FILTERS) {
      out[f.value] = filterStudents(students, f.value, '').length;
    }
    return out;
  }, [students]);

  const currentFilterLabel =
    FILTERS.find(f => f.value === filter)?.label ?? 'Todos os alunos';

  useEffect(() => {
    let mutated = false;
    const next = new URLSearchParams(searchParams);
    if (next.get('new') === '1') {
      setCreating(true);
      next.delete('new');
      mutated = true;
    }
    if (next.get('filter')) {
      next.delete('filter');
      mutated = true;
    }
    if (mutated) setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = filterStudents(students, filter, query);

  return (
    <div className="screen">
      <div className="row-between">
        <div>
          <p className="text-micro">Alunos</p>
          <h1 style={{ marginTop: 'var(--space-xs)' }}>Cadastros</h1>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setCreating(true)}
        >
          Novo
        </button>
      </div>

      <div
        className="row"
        style={{
          marginTop: 'var(--space-lg)',
          gap: 'var(--space-sm)',
          position: 'relative',
        }}
      >
        <Search
          size={16}
          color="var(--muted)"
          style={{
            position: 'absolute',
            left: 'var(--space-md)',
            pointerEvents: 'none',
          }}
        />
        <input
          className="input"
          type="search"
          placeholder="Buscar por nome, e-mail ou telefone"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{ paddingLeft: 36 }}
        />
      </div>

      <div style={{ marginTop: 'var(--space-md)' }}>
        <button
          type="button"
          className="alunos-filter-trigger"
          onClick={() => setFilterPickerOpen(true)}
          aria-haspopup="listbox"
          aria-expanded={filterPickerOpen}
        >
          {currentFilterLabel}
          <span className="alunos-filter-trigger-count">
            {counts[filter]}
          </span>
        </button>
      </div>

      {filtered.length === 0 ? (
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
            Nenhum aluno
          </p>
          <p
            className="text-small text-muted"
            style={{ marginTop: 'var(--space-sm)' }}
          >
            Ajuste os filtros ou cadastre um aluno novo.
          </p>
        </div>
      ) : (
        <div className="admin-grid" style={{ marginTop: 'var(--space-lg)' }}>
          {filtered.map(s => (
            <Link key={s.id} to={`/admin/alunos/${s.id}`} className="alunos-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 'var(--space-md)',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 18,
                      fontWeight: 600,
                      lineHeight: 1.2,
                    }}
                  >
                    {s.name}
                  </p>
                  <p
                    className="text-small text-muted"
                    style={{ marginTop: 4 }}
                  >
                    {getPlanSubtitle(s)}
                  </p>
                </div>
                <span
                  className={STATUS_BADGE[s.status]}
                  style={{
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                    flexShrink: 0,
                  }}
                >
                  {STATUS_LABEL[s.status]}
                </span>
              </div>

              <div
                style={{
                  margin: 'var(--space-md) 0',
                  borderTop: '1px solid var(--border-soft)',
                }}
              />

              <p
                className="text-small text-muted"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 'var(--space-md)',
                }}
              >
                <span>{s.phone}</span>
                <span aria-hidden="true">•</span>
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {s.email}
                </span>
              </p>
            </Link>
          ))}
        </div>
      )}

      {filterPickerOpen && (
        <SelectSheet
          title="Filtrar alunos"
          value={filter}
          onChange={v => setFilter(v)}
          onClose={() => setFilterPickerOpen(false)}
          options={FILTERS.map(f => ({
            value: f.value,
            label: f.label,
            sublabel: `${counts[f.value]} ${
              counts[f.value] === 1 ? 'aluno' : 'alunos'
            }`,
          }))}
        />
      )}

      {creating && (
        <StudentInfoSheet
          onClose={() => setCreating(false)}
          onSubmit={input => {
            const created = createStudent(input);
            setCreating(false);
            if (created) {
              pushToast(
                'success',
                `${created.name} cadastrado · atribua um plano para ativar`,
              );
              navigate(`/admin/alunos/${created.id}`);
            } else {
              pushToast('error', 'E-mail já está em uso por outro aluno.');
            }
          }}
        />
      )}
    </div>
  );
}

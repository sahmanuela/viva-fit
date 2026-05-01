import type { CSSProperties } from 'react';
import { useState } from 'react';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { formatBRL } from '../../lib/format';
import { PlanFormSheet } from '../../components/PlanFormSheet';
import { ConfirmDeactivatePlanSheet } from '../../components/ConfirmDeactivatePlanSheet';
import type { Plan } from '../../types';

function pluralize(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function durationSuffix(days: number): string | null {
  if (days < 7) return null;

  if (days >= 365) {
    const years = Math.floor(days / 365);
    const rem = days - years * 365;
    const yearPart = pluralize(years, 'ano', 'anos');
    if (rem === 0) return yearPart;
    if (rem >= 30 && rem % 30 === 0) {
      return `${yearPart} e ${pluralize(rem / 30, 'mês', 'meses')}`;
    }
    return `${yearPart} e ${pluralize(rem, 'dia', 'dias')}`;
  }

  if (days >= 30) {
    const months = Math.floor(days / 30);
    const rem = days - months * 30;
    const monthPart = pluralize(months, 'mês', 'meses');
    if (rem === 0) return monthPart;
    return `${monthPart} e ${pluralize(rem, 'dia', 'dias')}`;
  }

  const weeks = Math.floor(days / 7);
  const rem = days - weeks * 7;
  const weekPart = pluralize(weeks, 'semana', 'semanas');
  if (rem === 0) return weekPart;
  return `${weekPart} e ${pluralize(rem, 'dia', 'dias')}`;
}

const detailRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: 'var(--space-md)',
  padding: 'var(--space-xs) 0',
};
const detailLabelStyle: CSSProperties = {
  fontSize: 'var(--text-small)',
  color: 'var(--text-soft)',
};
const detailValueStyle: CSSProperties = {
  fontSize: 'var(--text-small)',
  color: 'var(--text)',
  fontWeight: 600,
};

export function AdminPlanos() {
  const plans = useStore(s => s.plans);
  const createPlan = useStore(s => s.createPlan);
  const updatePlan = useStore(s => s.updatePlan);
  const togglePlanActive = useStore(s => s.togglePlanActive);
  const pushToast = useToastStore(s => s.push);

  const [editing, setEditing] = useState<Plan | null>(null);
  const [creating, setCreating] = useState(false);
  const [deactivating, setDeactivating] = useState<Plan | null>(null);

  function performToggle(p: Plan) {
    togglePlanActive(p.id);
    pushToast('info', p.active ? 'Plano desativado' : 'Plano reativado');
  }

  const sorted = [...plans].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.price_brl - b.price_brl;
  });

  return (
    <div className="screen">
      <div className="row-between">
        <div>
          <p className="text-micro">Planos</p>
          <h1 style={{ marginTop: 'var(--space-xs)' }}>Catálogo</h1>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setCreating(true)}
        >
          Novo
        </button>
      </div>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Alterações valem só para novas contratações. Quem já tem um plano
        ativo mantém as condições originais.
      </p>

      <div className="admin-grid" style={{ marginTop: 'var(--space-xl)' }}>
        {sorted.map(p => {
          const suffix = durationSuffix(p.duration_days);
          return (
            <div
              key={p.id}
              className={`plan-card${p.active ? '' : ' is-inactive'}`}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 'var(--space-md)',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 20,
                      fontWeight: 600,
                      lineHeight: 1.2,
                    }}
                  >
                    {p.name}
                  </p>
                  {p.description && (
                    <p
                      className="text-small text-muted"
                      style={{ marginTop: 'var(--space-xs)' }}
                    >
                      {p.description}
                    </p>
                  )}
                </div>
                <span
                  className={`badge ${p.active ? 'badge-available' : 'badge-full'}`}
                  style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}
                >
                  {p.active ? 'Ativo' : 'Inativo'}
                </span>
              </div>

              <div
                style={{
                  margin: 'var(--space-md) 0',
                  borderTop: '1px solid var(--border-soft)',
                }}
              />

              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
              >
                <div style={detailRowStyle}>
                  <span style={detailLabelStyle}>valor</span>
                  <span style={detailValueStyle}>
                    {formatBRL(p.price_brl)}
                  </span>
                </div>
                <div style={detailRowStyle}>
                  <span style={detailLabelStyle}>créditos por ciclo</span>
                  <span style={detailValueStyle}>
                    {p.credits === null ? 'Ilimitado' : p.credits}
                  </span>
                </div>
                <div style={detailRowStyle}>
                  <span style={detailLabelStyle}>duração (dias)</span>
                  <span style={detailValueStyle}>
                    {p.duration_days}
                    {suffix && (
                      <span
                        style={{
                          marginLeft: 4,
                          color: 'var(--text-soft)',
                          fontWeight: 400,
                        }}
                      >
                        ({suffix})
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div
                className="row"
                style={{
                  marginTop: 'var(--space-lg)',
                  gap: 'var(--space-sm)',
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => setEditing(p)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    if (p.active) setDeactivating(p);
                    else performToggle(p);
                  }}
                >
                  {p.active ? 'Desativar' : 'Reativar'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {creating && (
        <PlanFormSheet
          onClose={() => setCreating(false)}
          onSubmit={input => {
            createPlan(input);
            setCreating(false);
            pushToast('success', `Plano "${input.name}" criado`);
          }}
        />
      )}

      {editing && (
        <PlanFormSheet
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={input => {
            updatePlan(editing.id, input);
            setEditing(null);
            pushToast('success', 'Plano atualizado');
          }}
        />
      )}

      {deactivating && (
        <ConfirmDeactivatePlanSheet
          planName={deactivating.name}
          onClose={() => setDeactivating(null)}
          onConfirm={() => {
            performToggle(deactivating);
            setDeactivating(null);
          }}
        />
      )}
    </div>
  );
}

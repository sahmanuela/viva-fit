import { useState } from 'react';
import type { Plan } from '../types';

type FormPlan = {
  name: string;
  description: string;
  unlimited: boolean;
  credits: string;
  duration_days: string;
  price_brl: string;
};

type Props = {
  initial?: Plan;
  onSubmit: (input: Omit<Plan, 'id' | 'active'>) => void;
  onClose: () => void;
};

function fromPlan(plan?: Plan): FormPlan {
  return {
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    unlimited: plan?.credits === null,
    credits: plan?.credits === null ? '' : String(plan?.credits ?? ''),
    duration_days: String(plan?.duration_days ?? 30),
    price_brl: String(plan?.price_brl ?? ''),
  };
}

export function PlanFormSheet({ initial, onSubmit, onClose }: Props) {
  const [form, setForm] = useState<FormPlan>(() => fromPlan(initial));
  const [error, setError] = useState<string | null>(null);

  function field<K extends keyof FormPlan>(key: K, value: FormPlan[K]) {
    setForm(f => ({ ...f, [key]: value }));
    setError(null);
  }

  function submit() {
    if (!form.name.trim()) {
      setError('Nome é obrigatório.');
      return;
    }
    const credits = form.unlimited ? null : Number.parseInt(form.credits, 10);
    if (!form.unlimited && (Number.isNaN(credits as number) || (credits as number) < 1)) {
      setError('Créditos precisa ser um inteiro ≥ 1 (ou marque como ilimitado).');
      return;
    }
    const duration = Number.parseInt(form.duration_days, 10);
    if (Number.isNaN(duration) || duration < 1) {
      setError('Duração inválida.');
      return;
    }
    const price = Number.parseFloat(form.price_brl.replace(',', '.'));
    if (Number.isNaN(price) || price < 0) {
      setError('Preço inválido.');
      return;
    }
    onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      credits: form.unlimited ? null : (credits as number),
      duration_days: duration,
      price_brl: price,
    });
  }

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-form-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">{initial ? 'Editar plano' : 'Novo plano'}</p>
        <h2 id="plan-form-title" style={{ marginTop: 'var(--space-xs)' }}>
          {initial ? initial.name : 'Criar plano'}
        </h2>

        <div style={{ marginTop: 'var(--space-lg)' }}>
          <div className="field">
            <label className="label" htmlFor="plan-name">
              Nome
            </label>
            <input
              id="plan-name"
              className="input"
              type="text"
              value={form.name}
              onChange={e => field('name', e.target.value)}
              placeholder="Ex.: Plano Regular"
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="plan-desc">
              Descrição
            </label>
            <input
              id="plan-desc"
              className="input"
              type="text"
              value={form.description}
              onChange={e => field('description', e.target.value)}
              placeholder="Ex.: 12 sessões por mês"
              maxLength={120}
            />
            <p
              className="text-small text-muted"
              style={{ marginTop: 4, fontSize: 12 }}
            >
              {form.description.length}/120
            </p>
          </div>

          <div className="field">
            <label
              className="row"
              style={{ gap: 'var(--space-sm)', cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={form.unlimited}
                onChange={e => field('unlimited', e.target.checked)}
              />
              <span style={{ fontSize: 14 }}>Acesso ilimitado</span>
            </label>
          </div>

          {!form.unlimited && (
            <div className="field">
              <label className="label" htmlFor="plan-credits">
                Créditos por ciclo
              </label>
              <input
                id="plan-credits"
                className="input"
                type="number"
                min={1}
                value={form.credits}
                onChange={e => field('credits', e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label className="label" htmlFor="plan-duration">
              Duração (dias)
            </label>
            <input
              id="plan-duration"
              className="input"
              type="number"
              min={1}
              value={form.duration_days}
              onChange={e => field('duration_days', e.target.value)}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="plan-price">
              Preço (R$)
            </label>
            <input
              id="plan-price"
              className="input"
              type="number"
              min={0}
              step="0.01"
              value={form.price_brl}
              onChange={e => field('price_brl', e.target.value)}
            />
          </div>

          {error && <p className="field-error">{error}</p>}
        </div>

        <div
          style={{
            marginTop: 'var(--space-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-sm)',
          }}
        >
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={submit}
          >
            {initial ? 'Salvar alterações' : 'Criar plano'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={onClose}
          >
            Cancelar
          </button>
        </div>
      </div>
    </>
  );
}

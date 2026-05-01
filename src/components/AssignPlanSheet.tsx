import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useStore } from '../store';
import { formatBRL, weekdayAbbr } from '../lib/format';
import type { PaymentMethod, PaymentRecord } from '../types';
import {
  PickerSheet,
  formatDateLocal,
  parseDateLocal,
} from './PickerSheet';
import { SelectSheet } from './SelectSheet';

type Props = {
  studentId: string;
  isRenewal: boolean;
  onSubmit: (input: {
    plan_id: string;
    payment: PaymentRecord | null;
  }) => void;
  onClose: () => void;
};

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'pix', label: 'PIX' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'card', label: 'Cartão' },
  { value: 'other', label: 'Outro' },
];

export function AssignPlanSheet({
  isRenewal,
  onSubmit,
  onClose,
}: Props) {
  const plans = useStore(s => s.plans);
  const activePlans = plans.filter(p => p.active);
  const [planId, setPlanId] = useState(activePlans[0]?.id ?? '');
  const [confirmedPayment, setConfirmedPayment] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [paymentDate, setPaymentDate] = useState(() =>
    format(new Date(), 'yyyy-MM-dd'),
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [planPickerOpen, setPlanPickerOpen] = useState(false);
  const [methodPickerOpen, setMethodPickerOpen] = useState(false);

  const selected = plans.find(p => p.id === planId);
  const selectedMethod = METHODS.find(m => m.value === method);

  function planSummary(p: { credits: number | null; price_brl: number }): string {
    const credits = p.credits === null ? 'ilimitado' : `${p.credits} créditos`;
    return `${credits} · ${formatBRL(p.price_brl)}`;
  }

  function submit() {
    if (!planId) return setError('Selecione um plano.');
    const payment: PaymentRecord | null = confirmedPayment
      ? {
          method,
          date: paymentDate,
          note: note.trim() || undefined,
        }
      : null;
    onSubmit({ plan_id: planId, payment });
  }

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-plan-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">
          {isRenewal ? 'Renovar plano' : 'Atribuir plano'}
        </p>
        <h2
          id="assign-plan-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          {isRenewal ? 'Novo ciclo' : 'Primeiro plano'}
        </h2>
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          {isRenewal
            ? 'O ciclo atual será fechado. Créditos remanescentes expiram automaticamente — você pode restaurá-los na lista de créditos expirados.'
            : 'A conta será ativada assim que o pagamento for confirmado.'}
        </p>

        <div style={{ marginTop: 'var(--space-lg)' }}>
          <div className="field">
            <label className="label" htmlFor="assign-plan">
              Plano
            </label>
            <button
              id="assign-plan"
              type="button"
              className={`input-button input-button-select${selected ? '' : ' is-placeholder'}`}
              onClick={() => setPlanPickerOpen(true)}
            >
              {selected
                ? `${selected.name} — ${planSummary(selected)}`
                : 'Selecionar plano'}
            </button>
            {selected && (
              <p
                className="text-small text-muted"
                style={{ marginTop: 'var(--space-xs)' }}
              >
                {selected.duration_days} dias · {selected.description}
              </p>
            )}
          </div>

          <div className="field">
            <label
              className="row"
              style={{ gap: 'var(--space-sm)', cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={confirmedPayment}
                onChange={e => setConfirmedPayment(e.target.checked)}
              />
              <span style={{ fontSize: 14 }}>
                Pagamento já confirmado
              </span>
            </label>
            <p
              className="text-small text-muted"
              style={{ marginTop: 'var(--space-xs)' }}
            >
              Desmarque para deixar o ciclo em "aguardando pagamento".
            </p>
          </div>

          {confirmedPayment && (
            <>
              <div className="field">
                <label className="label" htmlFor="assign-method">
                  Forma de pagamento
                </label>
                <button
                  id="assign-method"
                  type="button"
                  className="input-button input-button-select"
                  onClick={() => setMethodPickerOpen(true)}
                >
                  {selectedMethod?.label ?? 'Selecionar'}
                </button>
              </div>

              <div className="field">
                <label className="label" htmlFor="assign-date">
                  Data do pagamento
                </label>
                <button
                  id="assign-date"
                  type="button"
                  className="input-button"
                  onClick={() => setDatePickerOpen(true)}
                >
                  {`${weekdayAbbr(parseDateLocal(paymentDate))}. ${format(
                    parseDateLocal(paymentDate),
                    "dd 'de' MMMM yyyy",
                    { locale: ptBR },
                  )}`}
                </button>
              </div>

              <div className="field">
                <label className="label" htmlFor="assign-note">
                  Observação (opcional)
                </label>
                <input
                  id="assign-note"
                  className="input"
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="Ex.: parcelado em 2x"
                  maxLength={120}
                />
              </div>
            </>
          )}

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
            {isRenewal ? 'Renovar plano' : 'Atribuir plano'}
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

      {datePickerOpen && (
        <PickerSheet
          mode="date"
          title="Data do pagamento"
          value={parseDateLocal(paymentDate)}
          onConfirm={d => {
            setPaymentDate(formatDateLocal(d));
            setDatePickerOpen(false);
          }}
          onClose={() => setDatePickerOpen(false)}
        />
      )}

      {planPickerOpen && (
        <SelectSheet
          title="Escolha o plano"
          value={planId}
          onChange={v => {
            setPlanId(v);
            setError(null);
          }}
          onClose={() => setPlanPickerOpen(false)}
          options={activePlans.map(p => ({
            value: p.id,
            label: p.name,
            sublabel: planSummary(p),
          }))}
        />
      )}

      {methodPickerOpen && (
        <SelectSheet
          title="Forma de pagamento"
          value={method}
          onChange={v => setMethod(v)}
          onClose={() => setMethodPickerOpen(false)}
          options={METHODS.map(m => ({
            value: m.value,
            label: m.label,
          }))}
        />
      )}
    </>
  );
}

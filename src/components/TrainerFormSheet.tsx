import { useState } from 'react';
import { useStore } from '../store';
import { AvatarUploadField } from './AvatarUploadField';
import type { Trainer } from '../types';

type FormState = {
  name: string;
  email: string;
  phone: string;
  bio: string;
  modality: string;
  capacity: string;
  photo_url: string;
};

type FieldKey = 'name' | 'email' | 'phone' | 'modality' | 'capacity';
type Errors = Partial<Record<FieldKey, string>>;

type Props = {
  initial?: Trainer;
  onSubmit: (input: {
    name: string;
    email: string;
    phone: string;
    bio?: string;
    modality?: string;
    capacity: number;
    photo_url?: string;
  }) => void;
  onClose: () => void;
};

function fromTrainer(t?: Trainer): FormState {
  return {
    name: t?.name ?? '',
    email: t?.email ?? '',
    phone: t?.phone ?? '',
    bio: t?.bio ?? '',
    modality: t?.modality ?? 'Personal Training',
    capacity: String(t?.capacity ?? 4),
    photo_url: t?.photo_url ?? '',
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function maskPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function validateName(name: string): string | null {
  const v = name.trim();
  if (!v) return 'Nome é obrigatório.';
  if (v.length < 2) return 'Informe o nome completo.';
  if (!v.includes(' ')) return 'Informe nome e sobrenome.';
  return null;
}

function validateEmail(
  email: string,
  trainers: Trainer[],
  initialId?: string,
): string | null {
  const v = email.trim().toLowerCase();
  if (!v) return 'E-mail é obrigatório.';
  if (!EMAIL_RE.test(v)) return 'E-mail inválido.';
  const collides = trainers.some(
    t => t.id !== initialId && t.email.toLowerCase() === v,
  );
  if (collides) return 'Esse e-mail já está em uso por outro trainer.';
  return null;
}

function validatePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 0) return 'Telefone é obrigatório.';
  if (digits.length < 10 || digits.length > 11) {
    return 'Telefone inválido — informe DDD + número.';
  }
  return null;
}

function validateModality(modality: string): string | null {
  if (!modality.trim()) return 'Modalidade é obrigatória.';
  return null;
}

function validateCapacity(capacity: string): string | null {
  const n = Number.parseInt(capacity, 10);
  if (Number.isNaN(n) || n < 1 || n > 10) {
    return 'Capacidade precisa ser entre 1 e 10.';
  }
  return null;
}

export function TrainerFormSheet({ initial, onSubmit, onClose }: Props) {
  const trainers = useStore(s => s.trainers);
  const [form, setForm] = useState<FormState>(() => fromTrainer(initial));
  const [errors, setErrors] = useState<Errors>({});

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(f => ({ ...f, [key]: value }));
    if (key in errors) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[key as FieldKey];
        return next;
      });
    }
  }

  function runValidator(key: FieldKey, state: FormState): string | null {
    switch (key) {
      case 'name':
        return validateName(state.name);
      case 'email':
        return validateEmail(state.email, trainers, initial?.id);
      case 'phone':
        return validatePhone(state.phone);
      case 'modality':
        return validateModality(state.modality);
      case 'capacity':
        return validateCapacity(state.capacity);
    }
  }

  function validateField(key: FieldKey) {
    const msg = runValidator(key, form);
    setErrors(prev => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  }

  function submit() {
    const keys: FieldKey[] = ['name', 'email', 'phone', 'modality', 'capacity'];
    const next: Errors = {};
    for (const k of keys) {
      const msg = runValidator(k, form);
      if (msg) next[k] = msg;
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const phoneDigits = form.phone.replace(/\D/g, '');
    onSubmit({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: maskPhoneBR(phoneDigits),
      bio: form.bio.trim(),
      modality: form.modality.trim(),
      capacity: Number.parseInt(form.capacity, 10),
      photo_url: form.photo_url.trim() || undefined,
    });
  }

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trainer-form-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">
          {initial ? 'Editar personal trainer' : 'Novo personal trainer'}
        </p>
        <h2
          id="trainer-form-title"
          style={{ marginTop: 'var(--space-xs)' }}
        >
          {initial ? initial.name : 'Cadastrar personal trainer'}
        </h2>

        <AvatarUploadField
          name={form.name || initial?.name || ''}
          value={form.photo_url}
          onChange={next => setField('photo_url', next)}
        />

        <div>
          <div className="field">
            <label className="label" htmlFor="trainer-name">
              Nome completo
            </label>
            <input
              id="trainer-name"
              className="input"
              type="text"
              value={form.name}
              onChange={e => setField('name', e.target.value)}
              onBlur={() => validateField('name')}
              autoComplete="name"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'trainer-name-err' : undefined}
            />
            {errors.name && (
              <p id="trainer-name-err" className="field-error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="trainer-email">
              E-mail
            </label>
            <input
              id="trainer-email"
              className="input"
              type="email"
              value={form.email}
              onChange={e => setField('email', e.target.value)}
              onBlur={() => validateField('email')}
              autoComplete="email"
              inputMode="email"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'trainer-email-err' : undefined}
            />
            {errors.email && (
              <p id="trainer-email-err" className="field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="trainer-phone">
              Telefone
            </label>
            <input
              id="trainer-phone"
              className="input"
              type="tel"
              value={form.phone}
              onChange={e => setField('phone', maskPhoneBR(e.target.value))}
              onBlur={() => validateField('phone')}
              placeholder="(47) 99876-1122"
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? 'trainer-phone-err' : undefined}
            />
            {errors.phone && (
              <p id="trainer-phone-err" className="field-error">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="trainer-modality">
              Modalidade
            </label>
            <input
              id="trainer-modality"
              className="input"
              type="text"
              value={form.modality}
              onChange={e => setField('modality', e.target.value)}
              onBlur={() => validateField('modality')}
              aria-invalid={errors.modality ? true : undefined}
              aria-describedby={
                errors.modality ? 'trainer-modality-err' : undefined
              }
            />
            {errors.modality && (
              <p id="trainer-modality-err" className="field-error">
                {errors.modality}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="trainer-capacity">
              Capacidade por sessão (1–10)
            </label>
            <input
              id="trainer-capacity"
              className="input"
              type="number"
              min={1}
              max={10}
              value={form.capacity}
              onChange={e => setField('capacity', e.target.value)}
              onBlur={() => validateField('capacity')}
              inputMode="numeric"
              aria-invalid={errors.capacity ? true : undefined}
              aria-describedby={
                errors.capacity ? 'trainer-capacity-err' : undefined
              }
            />
            {errors.capacity && (
              <p id="trainer-capacity-err" className="field-error">
                {errors.capacity}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="trainer-bio">
              Bio (opcional)
            </label>
            <input
              id="trainer-bio"
              className="input"
              type="text"
              value={form.bio}
              onChange={e => setField('bio', e.target.value)}
              maxLength={140}
            />
          </div>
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
            {initial ? 'Salvar alterações' : 'Cadastrar personal trainer'}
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

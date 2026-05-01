import { useState } from 'react';
import { useStore } from '../store';
import type { Student } from '../types';

type Props = {
  initial?: Student;
  onSubmit: (input: { name: string; email: string; phone: string }) => void;
  onClose: () => void;
};

type FieldKey = 'name' | 'email' | 'phone';
type Errors = Partial<Record<FieldKey, string>>;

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
  students: Student[],
  initialId?: string,
): string | null {
  const v = email.trim().toLowerCase();
  if (!v) return 'E-mail é obrigatório.';
  if (!EMAIL_RE.test(v)) return 'E-mail inválido.';
  const collides = students.some(
    s => s.id !== initialId && s.email.toLowerCase() === v,
  );
  if (collides) return 'Esse e-mail já está em uso por outro aluno.';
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

export function StudentInfoSheet({ initial, onSubmit, onClose }: Props) {
  const students = useStore(s => s.students);
  const [name, setName] = useState(initial?.name ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [phone, setPhone] = useState(maskPhoneBR(initial?.phone ?? ''));
  const [errors, setErrors] = useState<Errors>({});

  function clearError(key: FieldKey) {
    setErrors(prev => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function runValidator(key: FieldKey): string | null {
    switch (key) {
      case 'name':
        return validateName(name);
      case 'email':
        return validateEmail(email, students, initial?.id);
      case 'phone':
        return validatePhone(phone);
    }
  }

  function validateField(key: FieldKey) {
    const msg = runValidator(key);
    setErrors(prev => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  }

  function submit() {
    const keys: FieldKey[] = ['name', 'email', 'phone'];
    const next: Errors = {};
    for (const k of keys) {
      const msg = runValidator(k);
      if (msg) next[k] = msg;
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    onSubmit({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: maskPhoneBR(phone),
    });
  }

  return (
    <>
      <div className="sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-form-title"
      >
        <div className="sheet-handle" aria-hidden="true" />
        <p className="text-micro">{initial ? 'Editar aluno' : 'Novo aluno'}</p>
        <h2 id="student-form-title" style={{ marginTop: 'var(--space-xs)' }}>
          {initial ? initial.name : 'Cadastrar aluno'}
        </h2>
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          {initial
            ? 'Atualize os dados de contato. O plano e os créditos são gerenciados separadamente.'
            : 'A conta começa inativa. Para liberar bookings, atribua um plano e confirme o pagamento.'}
        </p>

        <div style={{ marginTop: 'var(--space-lg)' }}>
          <div className="field">
            <label className="label" htmlFor="student-name">
              Nome completo
            </label>
            <input
              id="student-name"
              className="input"
              type="text"
              value={name}
              onChange={e => {
                setName(e.target.value);
                clearError('name');
              }}
              onBlur={() => validateField('name')}
              autoComplete="name"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'student-name-err' : undefined}
            />
            {errors.name && (
              <p id="student-name-err" className="field-error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="student-email">
              E-mail
            </label>
            <input
              id="student-email"
              className="input"
              type="email"
              value={email}
              onChange={e => {
                setEmail(e.target.value);
                clearError('email');
              }}
              onBlur={() => validateField('email')}
              autoComplete="email"
              inputMode="email"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'student-email-err' : undefined}
            />
            {errors.email && (
              <p id="student-email-err" className="field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="field">
            <label className="label" htmlFor="student-phone">
              Telefone
            </label>
            <input
              id="student-phone"
              className="input"
              type="tel"
              value={phone}
              onChange={e => {
                setPhone(maskPhoneBR(e.target.value));
                clearError('phone');
              }}
              onBlur={() => validateField('phone')}
              placeholder="(47) 99876-1122"
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? 'student-phone-err' : undefined}
            />
            {errors.phone && (
              <p id="student-phone-err" className="field-error">
                {errors.phone}
              </p>
            )}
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
            {initial ? 'Salvar alterações' : 'Cadastrar'}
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

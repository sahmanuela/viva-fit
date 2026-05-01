import { useState } from 'react';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { RecurringDayCard } from '../../components/RecurringDayCard';
import type { TimeBlock, Weekday } from '../../types';

const WEEKDAY_ORDER: { day: Weekday; label: string }[] = [
  { day: 1, label: 'Segunda' },
  { day: 2, label: 'Terça' },
  { day: 3, label: 'Quarta' },
  { day: 4, label: 'Quinta' },
  { day: 5, label: 'Sexta' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INSTAGRAM_RE = /^@?[A-Za-z0-9._]{1,30}$/;

type FieldKey =
  | 'name'
  | 'windowHours'
  | 'duration'
  | 'about'
  | 'sinceYear'
  | 'addressStreet'
  | 'addressCity'
  | 'addressState'
  | 'addressCountry'
  | 'whatsapp'
  | 'email'
  | 'instagram';

type Errors = Partial<Record<FieldKey, string>>;

const BASICS_KEYS: FieldKey[] = ['name', 'windowHours', 'duration'];
const IDENTITY_KEYS: FieldKey[] = [
  'about',
  'sinceYear',
  'addressStreet',
  'addressCity',
  'addressState',
  'addressCountry',
  'whatsapp',
  'email',
  'instagram',
];

function digitsOnly(v: string, max = 99): string {
  return v.replace(/\D/g, '').slice(0, max);
}

function maskState(v: string): string {
  return v.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
}

function maskWhatsApp(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 15);
  if (d.length === 0) return '';
  if (d.length <= 2) return `+${d}`;
  if (d.length <= 4) return `+${d.slice(0, 2)} ${d.slice(2)}`;
  if (d.length <= 8) {
    return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4)}`;
  }
  if (d.length <= 12) {
    return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 8)}-${d.slice(8)}`;
  }
  return `+${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 9)}-${d.slice(9)}`;
}

export function AdminConfiguracao() {
  const studio = useStore(s => s.studio);
  const updateStudio = useStore(s => s.updateStudioConfig);
  const resetToSeed = useStore(s => s.resetToSeed);
  const pushToast = useToastStore(s => s.push);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const [editingDay, setEditingDay] = useState<Weekday | null>(null);
  const [name, setName] = useState(studio.name);
  const [windowHours, setWindowHours] = useState(
    String(studio.cancellation_window_hours),
  );
  const [duration, setDuration] = useState(
    String(studio.session_duration_minutes),
  );

  const [about, setAbout] = useState(studio.about ?? '');
  const [sinceYear, setSinceYear] = useState(
    studio.since_year ? String(studio.since_year) : '',
  );
  const [addressStreet, setAddressStreet] = useState(
    studio.address?.street ?? '',
  );
  const [addressCity, setAddressCity] = useState(studio.address?.city ?? '');
  const [addressState, setAddressState] = useState(
    studio.address?.state ?? '',
  );
  const [addressCountry, setAddressCountry] = useState(
    studio.address?.country ?? 'Brasil',
  );
  const [whatsapp, setWhatsapp] = useState(maskWhatsApp(studio.whatsapp ?? ''));
  const [email, setEmail] = useState(studio.email ?? '');
  const [instagram, setInstagram] = useState(studio.instagram ?? '');

  const [errors, setErrors] = useState<Errors>({});

  function clearError(key: FieldKey) {
    setErrors(prev => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateValue(key: FieldKey, value: string): string | null {
    switch (key) {
      case 'name':
        return value.trim() ? null : 'Nome do estúdio é obrigatório.';
      case 'windowHours': {
        const n = Number.parseInt(value, 10);
        if (Number.isNaN(n) || n < 0 || n > 168) {
          return 'Informe um valor entre 0 e 168 horas.';
        }
        return null;
      }
      case 'duration': {
        const n = Number.parseInt(value, 10);
        if (Number.isNaN(n) || n < 15 || n > 240) {
          return 'Informe um valor entre 15 e 240 minutos.';
        }
        return null;
      }
      case 'about':
        return null;
      case 'sinceYear': {
        if (!value.trim()) return null;
        const n = Number.parseInt(value, 10);
        const cur = new Date().getFullYear();
        if (Number.isNaN(n) || n < 1900 || n > cur) {
          return `Informe um ano entre 1900 e ${cur}.`;
        }
        return null;
      }
      case 'addressStreet':
        return null;
      case 'addressCity':
        return value.trim() ? null : 'Cidade é obrigatória.';
      case 'addressState':
        if (!value.trim()) return 'Estado é obrigatório.';
        if (!/^[A-Z]{2}$/.test(value.trim())) {
          return 'Use a sigla com 2 letras.';
        }
        return null;
      case 'addressCountry':
        return value.trim() ? null : 'País é obrigatório.';
      case 'whatsapp': {
        if (!value.trim()) return null;
        const d = value.replace(/\D/g, '');
        if (d.length < 10 || d.length > 15) {
          return 'Informe DDI + DDD + número (10–15 dígitos).';
        }
        return null;
      }
      case 'email':
        if (!value.trim()) return null;
        return EMAIL_RE.test(value.trim()) ? null : 'E-mail inválido.';
      case 'instagram':
        if (!value.trim()) return null;
        return INSTAGRAM_RE.test(value.trim())
          ? null
          : 'Use letras, números, _ ou . (até 30).';
    }
  }

  function currentValue(key: FieldKey): string {
    switch (key) {
      case 'name':
        return name;
      case 'windowHours':
        return windowHours;
      case 'duration':
        return duration;
      case 'about':
        return about;
      case 'sinceYear':
        return sinceYear;
      case 'addressStreet':
        return addressStreet;
      case 'addressCity':
        return addressCity;
      case 'addressState':
        return addressState;
      case 'addressCountry':
        return addressCountry;
      case 'whatsapp':
        return whatsapp;
      case 'email':
        return email;
      case 'instagram':
        return instagram;
    }
  }

  function validateField(key: FieldKey) {
    const msg = validateValue(key, currentValue(key));
    setErrors(prev => {
      const next = { ...prev };
      if (msg) next[key] = msg;
      else delete next[key];
      return next;
    });
  }

  function validateGroup(keys: FieldKey[]): Errors {
    const next: Errors = {};
    for (const k of keys) {
      const msg = validateValue(k, currentValue(k));
      if (msg) next[k] = msg;
    }
    return next;
  }

  function saveBasics() {
    const groupErrors = validateGroup(BASICS_KEYS);
    if (Object.keys(groupErrors).length > 0) {
      setErrors(prev => ({ ...prev, ...groupErrors }));
      return;
    }
    updateStudio({
      name: name.trim(),
      cancellation_window_hours: Number.parseInt(windowHours, 10),
      session_duration_minutes: Number.parseInt(duration, 10),
    });
    pushToast('success', 'Configuração salva');
  }

  function saveDay(day: Weekday, blocks: TimeBlock[]) {
    updateStudio({
      operating_hours: { ...studio.operating_hours, [day]: blocks },
    });
    setEditingDay(null);
    pushToast('success', 'Horário do estúdio atualizado');
  }

  function savePublicIdentity() {
    const groupErrors = validateGroup(IDENTITY_KEYS);
    if (Object.keys(groupErrors).length > 0) {
      setErrors(prev => ({ ...prev, ...groupErrors }));
      return;
    }
    const yearNum = sinceYear.trim()
      ? Number.parseInt(sinceYear.trim(), 10)
      : undefined;
    updateStudio({
      about: about.trim() || undefined,
      since_year: yearNum,
      address: {
        street: addressStreet.trim() || undefined,
        city: addressCity.trim(),
        state: addressState.trim(),
        country: addressCountry.trim(),
      },
      whatsapp: whatsapp.trim().replace(/\D/g, '') || undefined,
      email: email.trim() || undefined,
      instagram: instagram.trim() || undefined,
    });
    pushToast('success', 'Identidade pública atualizada');
  }

  return (
    <div className="screen">
      <p className="text-micro">Configuração</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Regras do estúdio</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Mudanças na janela de cancelamento e duração padrão se aplicam apenas
        a bookings novos. Bookings existentes preservam as regras vigentes
        quando foram criados.
      </p>

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Identidade e regras</h2>
      <div
        className="card"
        style={{ marginTop: 'var(--space-md)', padding: 'var(--space-lg)' }}
      >
        <div className="field">
          <label className="label" htmlFor="studio-name">
            Nome do estúdio
          </label>
          <input
            id="studio-name"
            className="input"
            type="text"
            value={name}
            onChange={e => {
              setName(e.target.value);
              clearError('name');
            }}
            onBlur={() => validateField('name')}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'studio-name-err' : undefined}
          />
          {errors.name && (
            <p id="studio-name-err" className="field-error">
              {errors.name}
            </p>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-window">
            Janela de cancelamento (horas)
          </label>
          <input
            id="studio-window"
            className="input"
            type="number"
            min={0}
            max={168}
            value={windowHours}
            onChange={e => {
              setWindowHours(e.target.value);
              clearError('windowHours');
            }}
            onBlur={() => validateField('windowHours')}
            inputMode="numeric"
            aria-invalid={errors.windowHours ? true : undefined}
            aria-describedby={
              errors.windowHours ? 'studio-window-err' : undefined
            }
          />
          {errors.windowHours && (
            <p id="studio-window-err" className="field-error">
              {errors.windowHours}
            </p>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-duration">
            Duração padrão da sessão (minutos)
          </label>
          <input
            id="studio-duration"
            className="input"
            type="number"
            min={15}
            max={240}
            step={5}
            value={duration}
            onChange={e => {
              setDuration(e.target.value);
              clearError('duration');
            }}
            onBlur={() => validateField('duration')}
            inputMode="numeric"
            aria-invalid={errors.duration ? true : undefined}
            aria-describedby={
              errors.duration ? 'studio-duration-err' : undefined
            }
          />
          {errors.duration && (
            <p id="studio-duration-err" className="field-error">
              {errors.duration}
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-block"
          style={{ marginTop: 'var(--space-md)' }}
          onClick={saveBasics}
        >
          Salvar alterações
        </button>
      </div>

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Identidade pública</h2>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Tudo o que estiver aqui aparece em "Sobre a academia" para os alunos.
      </p>
      <div
        className="card"
        style={{ marginTop: 'var(--space-md)', padding: 'var(--space-lg)' }}
      >
        <div className="field">
          <label className="label" htmlFor="studio-about">
            Sobre o estúdio
          </label>
          <textarea
            id="studio-about"
            className="input"
            value={about}
            onChange={e => {
              setAbout(e.target.value);
              clearError('about');
            }}
            onBlur={() => validateField('about')}
            placeholder="Pitch curto que aparece no topo da tela 'Sobre'"
            maxLength={280}
            style={{
              height: 160,
              padding: 'var(--space-md)',
              resize: 'vertical',
              fontFamily: 'var(--font-sans)',
              lineHeight: 1.5,
            }}
          />
          <p
            className="text-small text-muted"
            style={{ marginTop: 'var(--space-xs)' }}
          >
            {about.length}/280
          </p>
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-since">
            Ano de fundação
          </label>
          <input
            id="studio-since"
            className="input"
            type="text"
            value={sinceYear}
            onChange={e => {
              setSinceYear(digitsOnly(e.target.value, 4));
              clearError('sinceYear');
            }}
            onBlur={() => validateField('sinceYear')}
            placeholder="Ex.: 2023"
            inputMode="numeric"
            maxLength={4}
            aria-invalid={errors.sinceYear ? true : undefined}
            aria-describedby={
              errors.sinceYear ? 'studio-since-err' : undefined
            }
          />
          {errors.sinceYear && (
            <p id="studio-since-err" className="field-error">
              {errors.sinceYear}
            </p>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-street">
            Endereço (rua e número)
          </label>
          <input
            id="studio-street"
            className="input"
            type="text"
            value={addressStreet}
            onChange={e => setAddressStreet(e.target.value)}
            placeholder="Rua das Palmeiras, 124 · Centro"
            autoComplete="street-address"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-city">
            Cidade
          </label>
          <input
            id="studio-city"
            className="input"
            type="text"
            value={addressCity}
            onChange={e => {
              setAddressCity(e.target.value);
              clearError('addressCity');
            }}
            onBlur={() => validateField('addressCity')}
            autoComplete="address-level2"
            aria-invalid={errors.addressCity ? true : undefined}
            aria-describedby={
              errors.addressCity ? 'studio-city-err' : undefined
            }
          />
          {errors.addressCity && (
            <p id="studio-city-err" className="field-error">
              {errors.addressCity}
            </p>
          )}
        </div>
        <div
          className="row"
          style={{ gap: 'var(--space-md)', alignItems: 'flex-start' }}
        >
          <div className="field" style={{ flex: 1 }}>
            <label className="label" htmlFor="studio-state">
              Estado
            </label>
            <input
              id="studio-state"
              className="input"
              type="text"
              value={addressState}
              onChange={e => {
                setAddressState(maskState(e.target.value));
                clearError('addressState');
              }}
              onBlur={() => validateField('addressState')}
              maxLength={2}
              placeholder="SC"
              autoCapitalize="characters"
              aria-invalid={errors.addressState ? true : undefined}
              aria-describedby={
                errors.addressState ? 'studio-state-err' : undefined
              }
            />
            {errors.addressState && (
              <p id="studio-state-err" className="field-error">
                {errors.addressState}
              </p>
            )}
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label className="label" htmlFor="studio-country">
              País
            </label>
            <input
              id="studio-country"
              className="input"
              type="text"
              value={addressCountry}
              onChange={e => {
                setAddressCountry(e.target.value);
                clearError('addressCountry');
              }}
              onBlur={() => validateField('addressCountry')}
              autoComplete="country-name"
              aria-invalid={errors.addressCountry ? true : undefined}
              aria-describedby={
                errors.addressCountry ? 'studio-country-err' : undefined
              }
            />
            {errors.addressCountry && (
              <p id="studio-country-err" className="field-error">
                {errors.addressCountry}
              </p>
            )}
          </div>
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-whatsapp">
            WhatsApp (DDI + DDD + número)
          </label>
          <input
            id="studio-whatsapp"
            className="input"
            type="tel"
            value={whatsapp}
            onChange={e => {
              setWhatsapp(maskWhatsApp(e.target.value));
              clearError('whatsapp');
            }}
            onBlur={() => validateField('whatsapp')}
            placeholder="+55 47 99000-1010"
            inputMode="tel"
            autoComplete="tel"
            maxLength={18}
            aria-invalid={errors.whatsapp ? true : undefined}
            aria-describedby={
              errors.whatsapp ? 'studio-whatsapp-err' : undefined
            }
          />
          {errors.whatsapp && (
            <p id="studio-whatsapp-err" className="field-error">
              {errors.whatsapp}
            </p>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-email">
            E-mail
          </label>
          <input
            id="studio-email"
            className="input"
            type="email"
            value={email}
            onChange={e => {
              setEmail(e.target.value);
              clearError('email');
            }}
            onBlur={() => validateField('email')}
            placeholder="contato@vivafit.com.br"
            inputMode="email"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'studio-email-err' : undefined}
          />
          {errors.email && (
            <p id="studio-email-err" className="field-error">
              {errors.email}
            </p>
          )}
        </div>
        <div className="field">
          <label className="label" htmlFor="studio-ig">
            Instagram
          </label>
          <input
            id="studio-ig"
            className="input"
            type="text"
            value={instagram}
            onChange={e => {
              setInstagram(e.target.value);
              clearError('instagram');
            }}
            onBlur={() => validateField('instagram')}
            placeholder="@vivafit.studio"
            autoCapitalize="none"
            aria-invalid={errors.instagram ? true : undefined}
            aria-describedby={errors.instagram ? 'studio-ig-err' : undefined}
          />
          {errors.instagram && (
            <p id="studio-ig-err" className="field-error">
              {errors.instagram}
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-block"
          style={{ marginTop: 'var(--space-md)' }}
          onClick={savePublicIdentity}
        >
          Salvar identidade pública
        </button>
      </div>

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Dados de demonstração</h2>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Restaura os dados originais do protótipo (alunos, trainers, planos,
        agendamentos e bloqueios) com datas relativas a hoje. Útil quando o
        seed ficou velho ou após explorar o app.
      </p>
      {confirmingReset ? (
        <div
          className="card stack-sm"
          style={{
            marginTop: 'var(--space-md)',
            borderLeft: '4px solid var(--state-cancelled)',
          }}
        >
          <p style={{ fontWeight: 500 }}>
            Tem certeza? Esta ação apaga as alterações da sessão atual.
          </p>
          <div className="row" style={{ gap: 'var(--space-sm)' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ flex: 1 }}
              onClick={() => setConfirmingReset(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-destructive btn-sm"
              style={{ flex: 1 }}
              onClick={() => {
                resetToSeed();
                setConfirmingReset(false);
                pushToast('success', 'Dados de demonstração restaurados');
              }}
            >
              Restaurar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-secondary btn-block"
          style={{ marginTop: 'var(--space-md)' }}
          onClick={() => setConfirmingReset(true)}
        >
          Restaurar dados de demonstração
        </button>
      )}

      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Horário de funcionamento</h2>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Define os limites em que os trainers podem montar suas próprias
        agendas.
      </p>
      <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
        {WEEKDAY_ORDER.map(({ day, label }) => (
          <RecurringDayCard
            key={day}
            weekday={day}
            label={label}
            blocks={studio.operating_hours[day] ?? []}
            isEditing={editingDay === day}
            onStartEdit={() => setEditingDay(day)}
            onCancel={() => setEditingDay(null)}
            onSave={blocks => saveDay(day, blocks)}
          />
        ))}
      </div>
    </div>
  );
}

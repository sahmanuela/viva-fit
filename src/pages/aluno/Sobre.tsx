import {
  Calendar,
  Camera,
  Mail,
  MapPin,
  MessageCircle,
  Users2,
} from 'lucide-react';
import { useStore } from '../../store';
import { Avatar } from '../../components/Avatar';
import type { StudioConfig, Trainer, Weekday } from '../../types';

const WEEKDAY_ORDER: { day: Weekday; label: string }[] = [
  { day: 1, label: 'Segunda' },
  { day: 2, label: 'Terça' },
  { day: 3, label: 'Quarta' },
  { day: 4, label: 'Quinta' },
  { day: 5, label: 'Sexta' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
];

function instagramUrl(handle: string): string {
  const cleaned = handle.replace(/^@/, '');
  return `https://instagram.com/${cleaned}`;
}

function whatsappUrl(digits: string): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent('Olá! Vim pela Viva Fit.')}`;
}

function yearsSince(year?: number): number | null {
  if (!year) return null;
  return new Date().getFullYear() - year;
}

function renderHoursLine(blocks: StudioConfig['operating_hours'][Weekday]) {
  if (!blocks || blocks.length === 0) {
    return <span style={{ color: 'var(--muted)' }}>Fechado</span>;
  }
  return (
    <span style={{ fontWeight: 600, color: 'var(--text)' }}>
      {blocks.map((b, i) => (
        <span key={i}>
          {i > 0 && (
            <span
              style={{
                color: 'var(--primary-500)',
                margin: '0 6px',
                fontWeight: 700,
              }}
            >
              ·
            </span>
          )}
          {b.start}–{b.end}
        </span>
      ))}
    </span>
  );
}

function capacityLine(t: Trainer): string {
  return `Capacidade por sessão: ${t.capacity} ${t.capacity === 1 ? 'aluno' : 'alunos'}`;
}

export function AlunoSobre() {
  const studio = useStore(s => s.studio);
  const allTrainers = useStore(s => s.trainers);
  const trainers = allTrainers.filter(t => t.active);
  const years = yearsSince(studio.since_year);

  return (
    <div className="screen">
      <p className="text-micro">Sobre a academia</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>{studio.name}</h1>
      {years !== null && years > 0 && (
        <p
          className="text-small text-muted"
          style={{ marginTop: 'var(--space-sm)' }}
        >
          {years === 1 ? '1 ano' : `${years} anos`} de história · desde {studio.since_year}
        </p>
      )}

      {studio.about && (
        <div className="card" style={{ marginTop: 'var(--space-xl)' }}>
          <p
            className="text-small"
            style={{ color: 'var(--text-soft)', lineHeight: 1.6 }}
          >
            {studio.about}
          </p>
        </div>
      )}

      {/* Endereço */}
      {studio.address && (
        <>
          <h2 style={{ marginTop: 'var(--space-2xl)' }}>Onde nos encontrar</h2>
          <div
            className="card row"
            style={{
              marginTop: 'var(--space-md)',
              alignItems: 'flex-start',
              gap: 'var(--space-md)',
            }}
          >
            <span
              className="admin-link-card-icon"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <MapPin size={18} />
            </span>
            <div style={{ flex: 1 }}>
              {studio.address.street && (
                <p style={{ fontWeight: 500 }}>{studio.address.street}</p>
              )}
              <p
                className="text-small text-muted"
                style={{ marginTop: studio.address.street ? 2 : 0 }}
              >
                {studio.address.city} · {studio.address.state} ·{' '}
                {studio.address.country}
              </p>
            </div>
          </div>
        </>
      )}

      {/* Horário */}
      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Horário de funcionamento</h2>
      <div
        className="card"
        style={{ marginTop: 'var(--space-md)', padding: '0 var(--space-lg)' }}
      >
        {WEEKDAY_ORDER.map(({ day, label }) => {
          const blocks = studio.operating_hours[day] ?? [];
          const isClosed = blocks.length === 0;
          return (
            <div
              key={day}
              className="row-between"
              style={{
                padding: 'var(--space-md) 0',
                borderBottom: day === 0 ? 'none' : '1px solid var(--border-soft)',
              }}
            >
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 400,
                  color: 'var(--text-soft)',
                }}
              >
                {label}
              </span>
              <span className="text-small">{renderHoursLine(blocks)}</span>
            </div>
          );
        })}
      </div>

      {/* Equipe */}
      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Nossa equipe</h2>
      <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
        {trainers.map(t => (
          <div key={t.id} className="card">
            <div
              className="row"
              style={{ gap: 'var(--space-md)', alignItems: 'center' }}
            >
              <Avatar
                name={t.name}
                photoUrl={t.photo_url}
                size={48}
                fontSize={16}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 18,
                    fontWeight: 600,
                    lineHeight: 1.2,
                  }}
                >
                  {t.name}
                </p>
                <p
                  className="text-small text-muted"
                  style={{ marginTop: 2 }}
                >
                  {t.modality}
                </p>
              </div>
            </div>

            <div
              style={{
                margin: 'var(--space-md) 0',
                borderTop: '1px solid var(--border-soft)',
              }}
            />

            {t.bio && (
              <p
                className="text-small"
                style={{
                  color: 'var(--text-soft)',
                  lineHeight: 1.6,
                }}
              >
                {t.bio}
              </p>
            )}
            <p
              className="text-small"
              style={{
                marginTop: t.bio ? 'var(--space-md)' : 0,
                color: 'var(--text-soft)',
              }}
            >
              {capacityLine(t)}
            </p>
          </div>
        ))}
      </div>

      {/* Modalidades */}
      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Modalidades</h2>
      <div
        className="card"
        style={{ marginTop: 'var(--space-md)', padding: '0 var(--space-lg)' }}
      >
        <div className="row" style={{ padding: 'var(--space-md) 0', gap: 'var(--space-md)' }}>
          <Users2 size={18} color="var(--primary-600)" />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 500, fontSize: 14 }}>
              Personal Training
            </p>
            <p
              className="text-small text-muted"
              style={{ marginTop: 2 }}
            >
              Trabalhamos com turmas pequenas, de no máximo 4 alunos por sessão.
            </p>
          </div>
        </div>
        <div
          className="row"
          style={{
            padding: 'var(--space-md) 0',
            borderTop: '1px solid var(--border-soft)',
            gap: 'var(--space-md)',
          }}
        >
          <Calendar size={18} color="var(--primary-600)" />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 500, fontSize: 14 }}>
              Sessão de {studio.session_duration_minutes} minutos
            </p>
            <p
              className="text-small text-muted"
              style={{ marginTop: 2 }}
            >
              Cancelamento gratuito até {studio.cancellation_window_hours}h antes da aula.
            </p>
          </div>
        </div>
      </div>

      {/* Contato */}
      <h2 style={{ marginTop: 'var(--space-2xl)' }}>Fale com a gente</h2>
      <div className="stack" style={{ marginTop: 'var(--space-md)' }}>
        {studio.whatsapp && (
          <a
            className="admin-link-card"
            href={whatsappUrl(studio.whatsapp)}
            target="_blank"
            rel="noreferrer"
          >
            <span className="admin-link-card-icon" aria-hidden="true">
              <MessageCircle size={18} />
            </span>
            <span className="admin-link-card-text">
              <span className="admin-link-card-title">WhatsApp</span>
              <span className="admin-link-card-desc">
                Resposta rápida em horário comercial
              </span>
            </span>
          </a>
        )}
        {studio.email && (
          <a
            className="admin-link-card"
            href={`mailto:${studio.email}`}
          >
            <span className="admin-link-card-icon" aria-hidden="true">
              <Mail size={18} />
            </span>
            <span className="admin-link-card-text">
              <span className="admin-link-card-title">E-mail</span>
              <span className="admin-link-card-desc">{studio.email}</span>
            </span>
          </a>
        )}
        {studio.instagram && (
          <a
            className="admin-link-card"
            href={instagramUrl(studio.instagram)}
            target="_blank"
            rel="noreferrer"
          >
            <span className="admin-link-card-icon" aria-hidden="true">
              <Camera size={18} />
            </span>
            <span className="admin-link-card-text">
              <span className="admin-link-card-title">Instagram</span>
              <span className="admin-link-card-desc">
                {studio.instagram.startsWith('@')
                  ? studio.instagram
                  : `@${studio.instagram}`}
              </span>
            </span>
          </a>
        )}
      </div>

      <p
        className="text-small text-muted"
        style={{
          marginTop: 'var(--space-2xl)',
          textAlign: 'center',
          paddingBottom: 'var(--space-lg)',
        }}
      >
        Pagamentos aceitos: PIX · cartão · dinheiro
      </p>
    </div>
  );
}

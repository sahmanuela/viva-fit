import { useState } from 'react';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { TrainerFormSheet } from '../../components/TrainerFormSheet';
import { ConfirmDeactivateTrainerSheet } from '../../components/ConfirmDeactivateTrainerSheet';
import { Avatar } from '../../components/Avatar';
import type { Trainer } from '../../types';

export function AdminTrainers() {
  const trainers = useStore(s => s.trainers);
  const createTrainer = useStore(s => s.createTrainer);
  const updateTrainer = useStore(s => s.updateTrainer);
  const toggleTrainerActive = useStore(s => s.toggleTrainerActive);
  const pushToast = useToastStore(s => s.push);

  const [editing, setEditing] = useState<Trainer | null>(null);
  const [creating, setCreating] = useState(false);
  const [deactivating, setDeactivating] = useState<Trainer | null>(null);

  function performToggle(t: Trainer) {
    toggleTrainerActive(t.id);
    pushToast(
      'info',
      t.active
        ? `${t.name.split(' ')[0]} desativada`
        : `${t.name.split(' ')[0]} reativada`,
    );
  }

  const sorted = [...trainers].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="screen">
      <div className="row-between">
        <div>
          <p className="text-micro">Trainers</p>
          <h1 style={{ marginTop: 'var(--space-xs)' }}>Equipe</h1>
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
        Cada trainer monta a própria agenda e disponibilidade. Aqui você
        controla cadastro, modalidade, capacidade por sessão e ativação.
      </p>

      <div className="admin-grid" style={{ marginTop: 'var(--space-xl)' }}>
        {sorted.map(t => (
          <div
            key={t.id}
            className={`card${t.active ? '' : ' is-inactive'}`}
            style={!t.active ? { opacity: 0.6 } : undefined}
          >
            <div
              className="row"
              style={{
                gap: 'var(--space-md)',
                alignItems: 'flex-start',
              }}
            >
              <Avatar name={t.name} photoUrl={t.photo_url} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 18,
                    fontWeight: 500,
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
              <span
                className={`badge ${t.active ? 'badge-available' : 'badge-full'}`}
                style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}
              >
                {t.active ? 'Ativo' : 'Inativo'}
              </span>
            </div>

            {t.bio && (
              <p
                className="text-small"
                style={{
                  marginTop: 'var(--space-md)',
                  color: 'var(--text-soft)',
                }}
              >
                {t.bio}
              </p>
            )}

            <p
              className="text-small"
              style={{
                marginTop: 'var(--space-md)',
                color: 'var(--text-soft)',
              }}
            >
              Capacidade por sessão: {t.capacity}{' '}
              {t.capacity === 1 ? 'aluno' : 'alunos'}
            </p>

            <p
              className="text-small text-muted"
              style={{ marginTop: 'var(--space-md)' }}
            >
              <a href={`tel:${t.phone.replace(/\D/g, '')}`}>{t.phone}</a>
              <span
                aria-hidden="true"
                style={{ margin: '0 var(--space-sm)' }}
              >
                •
              </span>
              <a href={`mailto:${t.email}`}>{t.email}</a>
            </p>

            <div
              className="row"
              style={{
                marginTop: 'var(--space-lg)',
                gap: 'var(--space-sm)',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => setEditing(t)}
              >
                Editar
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ flex: 1 }}
                onClick={() => {
                  if (t.active) setDeactivating(t);
                  else performToggle(t);
                }}
              >
                {t.active ? 'Desativar' : 'Reativar'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {creating && (
        <TrainerFormSheet
          onClose={() => setCreating(false)}
          onSubmit={input => {
            createTrainer(input);
            setCreating(false);
            pushToast('success', `${input.name} cadastrado`);
          }}
        />
      )}

      {editing && (
        <TrainerFormSheet
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={input => {
            updateTrainer(editing.id, input);
            setEditing(null);
            pushToast('success', 'Trainer atualizado');
          }}
        />
      )}

      {deactivating && (
        <ConfirmDeactivateTrainerSheet
          trainerName={deactivating.name}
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

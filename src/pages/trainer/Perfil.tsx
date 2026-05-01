import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useStore } from '../../store';
import { useToastStore } from '../../store/toast';
import { Avatar } from '../../components/Avatar';
import { AvatarUploadField } from '../../components/AvatarUploadField';

export function TrainerPerfil() {
  const session = useStore(s => s.session);
  const trainer = useStore(s =>
    s.trainers.find(t => t.id === session.current_user_id),
  );
  const trainers = useStore(s => s.trainers);
  const updateTrainer = useStore(s => s.updateTrainer);
  const pushToast = useToastStore(s => s.push);

  const [name, setName] = useState(trainer?.name ?? '');
  const [email, setEmail] = useState(trainer?.email ?? '');
  const [phone, setPhone] = useState(trainer?.phone ?? '');
  const [bio, setBio] = useState(trainer?.bio ?? '');
  const [photoUrl, setPhotoUrl] = useState(trainer?.photo_url ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!trainer) return <Navigate to="/login" replace />;

  function clearError() {
    setError(null);
  }

  function save() {
    if (!trainer) return;
    if (!name.trim()) return setError('Nome é obrigatório.');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return setError('E-mail inválido.');
    }
    const collides = trainers.some(
      t => t.id !== trainer.id && t.email.toLowerCase() === normalizedEmail,
    );
    if (collides) {
      return setError('Esse e-mail já está em uso.');
    }
    if (!phone.trim()) return setError('Telefone é obrigatório.');

    const ok = updateTrainer(trainer.id, {
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      bio: bio.trim(),
      photo_url: photoUrl.trim() || undefined,
    });
    if (ok) {
      pushToast('success', 'Perfil atualizado');
    } else {
      setError('Não foi possível salvar — tente novamente.');
    }
  }

  return (
    <div className="screen">
      <p className="text-micro">Perfil</p>
      <h1 style={{ marginTop: 'var(--space-xs)' }}>Seu perfil</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        Atualize seus dados pessoais. Modalidade, capacidade e status da conta
        são gerenciados pelo administrador do estúdio.
      </p>

      <AvatarUploadField
        name={name || trainer.name}
        value={photoUrl}
        onChange={next => {
          setPhotoUrl(next);
          clearError();
        }}
      />

      <div>
        <div className="field">
          <label className="label" htmlFor="perfil-name">
            Nome completo
          </label>
          <input
            id="perfil-name"
            className="input"
            type="text"
            value={name}
            onChange={e => {
              setName(e.target.value);
              clearError();
            }}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="perfil-email">
            E-mail
          </label>
          <input
            id="perfil-email"
            className="input"
            type="email"
            value={email}
            onChange={e => {
              setEmail(e.target.value);
              clearError();
            }}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="perfil-phone">
            Telefone
          </label>
          <input
            id="perfil-phone"
            className="input"
            type="tel"
            value={phone}
            onChange={e => {
              setPhone(e.target.value);
              clearError();
            }}
            placeholder="(47) 99876-1122"
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="perfil-bio">
            Bio
          </label>
          <textarea
            id="perfil-bio"
            className="input"
            value={bio}
            onChange={e => {
              setBio(e.target.value);
              clearError();
            }}
            maxLength={140}
            style={{
              height: 160,
              padding: 'var(--space-md)',
              resize: 'vertical',
              fontFamily: 'var(--font-sans)',
              lineHeight: 1.5,
            }}
          />
        </div>
        {error && <p className="field-error">{error}</p>}
      </div>

      <div
        className="card row"
        style={{
          marginTop: 'var(--space-lg)',
          alignItems: 'center',
          gap: 'var(--space-md)',
        }}
      >
        <Avatar
          name={name || trainer.name}
          photoUrl={photoUrl || trainer.photo_url}
          size={56}
          fontSize={18}
        />
        <div style={{ flex: 1 }}>
          <p className="text-micro">{trainer.modality}</p>
          <p
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 18,
              fontWeight: 500,
              marginTop: 'var(--space-xs)',
            }}
          >
            {name || trainer.name}
          </p>
          <p className="text-small text-muted" style={{ marginTop: 2 }}>
            Capacidade por sessão: {trainer.capacity}
          </p>
        </div>
      </div>

      <button
        type="button"
        className="btn btn-primary btn-block"
        style={{ marginTop: 'var(--space-lg)' }}
        onClick={save}
      >
        Salvar alterações
      </button>
    </div>
  );
}

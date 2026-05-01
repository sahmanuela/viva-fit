import { useRef, useState } from 'react';
import { Avatar } from './Avatar';

type Props = {
  label?: string;
  name: string;
  value: string;
  onChange: (next: string) => void;
};

const MAX_BYTES = 2 * 1024 * 1024; // 2MB

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function PhotoUploadField({ label = 'Foto', name, value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Selecione um arquivo de imagem.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Imagem muito grande (máx. 2MB).');
      return;
    }
    const dataUrl = await readAsDataUrl(file);
    onChange(dataUrl);
  }

  return (
    <div className="field">
      <p className="label">{label}</p>
      <div
        className="row"
        style={{ alignItems: 'center', gap: 'var(--space-md)' }}
      >
        <Avatar name={name} photoUrl={value} size={56} fontSize={18} />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-xs)',
            flex: 1,
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={e => {
              void handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => inputRef.current?.click()}
          >
            {value ? 'Trocar foto' : 'Carregar foto'}
          </button>
          {value && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange('')}
            >
              Remover
            </button>
          )}
        </div>
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

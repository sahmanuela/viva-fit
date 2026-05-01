import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { Avatar } from './Avatar';

type Props = {
  name: string;
  value: string;
  onChange: (next: string) => void;
};

const MAX_BYTES = 2 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function AvatarUploadField({ name, value, onChange }: Props) {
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
    <div className="avatar-upload">
      <div className="avatar-upload-wrap">
        <Avatar name={name} photoUrl={value} size={112} fontSize={32} />
        <button
          type="button"
          className="avatar-upload-camera"
          onClick={() => inputRef.current?.click()}
          aria-label={value ? 'Trocar foto' : 'Adicionar foto'}
        >
          <Camera size={20} strokeWidth={2} />
        </button>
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
      </div>
      {value && (
        <button
          type="button"
          className="avatar-upload-remove"
          onClick={() => onChange('')}
        >
          Remover foto
        </button>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

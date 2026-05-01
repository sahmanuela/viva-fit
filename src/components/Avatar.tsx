import type { CSSProperties } from 'react';

type Props = {
  name: string;
  photoUrl?: string;
  size?: number;
  fontSize?: number;
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();
}

export function Avatar({ name, photoUrl, size, fontSize }: Props) {
  const style: CSSProperties = {};
  if (size) {
    style.width = size;
    style.height = size;
  }
  if (fontSize) style.fontSize = fontSize;

  if (photoUrl) {
    return (
      <span
        className="login-option-avatar"
        aria-hidden="true"
        style={{ ...style, padding: 0, overflow: 'hidden' }}
      >
        <img
          src={photoUrl}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </span>
    );
  }

  return (
    <span className="login-option-avatar" aria-hidden="true" style={style}>
      {getInitials(name)}
    </span>
  );
}

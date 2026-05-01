type Props = {
  eyebrow?: string;
  title: string;
  body?: string;
};

export function PlaceholderScreen({ eyebrow, title, body }: Props) {
  return (
    <div className="screen">
      {eyebrow && <p className="text-micro">{eyebrow}</p>}
      <h1 style={{ marginTop: 'var(--space-xs)' }}>{title}</h1>
      <p
        className="text-small text-muted"
        style={{ marginTop: 'var(--space-sm)' }}
      >
        {body ??
          'Esta tela será implementada em uma etapa seguinte do roadmap.'}
      </p>
    </div>
  );
}

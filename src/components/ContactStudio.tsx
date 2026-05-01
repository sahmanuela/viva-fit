import { useStore } from '../store';

const FALLBACK_WHATSAPP = '5547990001010';
const DEFAULT_MESSAGE = 'Olá! Preciso de ajuda com o meu plano da Viva Fit.';

type Props = {
  variant?: 'primary' | 'secondary';
  label?: string;
  message?: string;
  block?: boolean;
};

export function ContactStudio({
  variant = 'secondary',
  label = 'Falar com a studio',
  message = DEFAULT_MESSAGE,
  block = true,
}: Props) {
  const whatsapp = useStore(s => s.studio.whatsapp ?? FALLBACK_WHATSAPP);
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
  const cls =
    variant === 'primary'
      ? `btn btn-primary${block ? ' btn-block' : ''}`
      : `btn btn-secondary${block ? ' btn-block' : ''}`;
  return (
    <a className={cls} href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

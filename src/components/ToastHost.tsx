import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import { useToastStore } from '../store/toast';
import type { ToastVariant } from '../store/toast';

const ICON: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

export function ToastHost() {
  const toasts = useToastStore(s => s.toasts);
  const dismiss = useToastStore(s => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-host" role="region" aria-live="polite">
      {toasts.map(t => {
        const Icon = ICON[t.variant];
        return (
          <div key={t.id} className={`toast toast-${t.variant}`} role="status">
            <Icon size={18} aria-hidden="true" />
            <span style={{ flex: 1 }}>{t.message}</span>
            <button
              type="button"
              className="toast-dismiss"
              onClick={() => dismiss(t.id)}
              aria-label="Fechar notificação"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

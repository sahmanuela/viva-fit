import { create } from 'zustand';
import { uid } from '../lib/id';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export type Toast = {
  id: string;
  variant: ToastVariant;
  message: string;
};

type ToastStore = {
  toasts: Toast[];
  push: (variant: ToastVariant, message: string) => void;
  dismiss: (id: string) => void;
};

export const useToastStore = create<ToastStore>(set => ({
  toasts: [],
  push: (variant, message) => {
    const id = uid('toast');
    set(s => ({ toasts: [...s.toasts, { id, variant, message }] }));
    setTimeout(() => {
      set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }));
    }, 4000);
  },
  dismiss: id =>
    set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}));

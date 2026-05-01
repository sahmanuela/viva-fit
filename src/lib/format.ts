import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const WEEKDAY_ABBR = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
  });
}

export function formatDate(iso: string, pattern = 'dd/MM/yyyy'): string {
  return format(parseISO(iso), pattern, { locale: ptBR });
}

export function formatTime(iso: string): string {
  return format(parseISO(iso), 'HH:mm');
}

export function weekdayAbbr(d: Date): string {
  return WEEKDAY_ABBR[d.getDay()];
}

export function formatWeekdayShort(iso: string): string {
  // "Ter", "Qua", etc — 3-letter abbreviation (date-fns 4.x ptBR EEE no longer
  // returns the abbreviation with period, so we use a manual lookup).
  return WEEKDAY_ABBR[parseISO(iso).getDay()];
}

export function formatDayMonth(iso: string): string {
  return format(parseISO(iso), 'd MMMM', { locale: ptBR });
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
